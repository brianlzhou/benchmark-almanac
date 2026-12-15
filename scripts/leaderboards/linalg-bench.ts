import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.16675';

// Exact model identifiers from Table A.3 (including Gemini-3.0-Pro -> gemini-3.1-pro-preview,
// DeepSeek-V3 -> deepseek/deepseek-v3.2, Mistral-Large -> mistralai/mistral-large-2512)
const MODEL_MAP: Record<string, string> = {
  'openai-o1': 'o1',
  'gemini-3.0-pro': 'gemini-3.1-pro-preview',
  'deepseek-v3': 'DeepSeek-V3.2',
  'gpt-5.2': 'GPT-5.2',
  'qwen3-235b': 'Qwen3-235B-A22B-Instruct-2507',
  'mistral-large': 'Mistral-Large-2512',
  'claude-4.5-son.': 'Claude Sonnet 4.5',
  'claude-4.5-sonnet': 'Claude Sonnet 4.5',
  'qwen2.5-72b': 'Qwen2.5-72B-Instruct',
  'llama-3.3-70b': 'Llama-3.3-70B-Instruct',
  'gpt-4o': 'GPT-4o',
};

function normColKey(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (s.startsWith('claude-4.5-son')) return 'claude-4.5-sonnet';
  return s;
}

const board: Leaderboard = {
  benchmark: 'linalg-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables C.1 through C.3 exact accuracy across all 660 SymPy-certified 3x3, 4x4, and 5x5 matrix problems, mapped to exact model IDs from Table A.3 with format-specific trace counts from Tables D.1 through D.4 and paired with Table F.3 sign-error and Table G.3 hallucination counts.',
  headline: 'Exact accuracy (%) over all 660 problems computed from the sum of Total Correct across Tables C.1 (3x3), C.2 (4x4), and C.3 (5x5).',
  parts: {
    trace3: { name: '3×3 trace', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace4: { name: '4×4 trace', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace4LaTeX: { name: '4×4 trace (LaTeX)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace4List: { name: '4×4 trace (List)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace4Tabular: { name: '4×4 trace (Tabular)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace5: { name: '5×5 trace', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace5LaTeX: { name: '5×5 trace (LaTeX)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace5List: { name: '5×5 trace (List)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    trace5Tabular: { name: '5×5 trace (Tabular)', group: 'Trace correct out of 20', unit: 'score', better: 'higher' },
    dim3x3: { name: '3x3 Matrices (220 Qs)', unit: '%', better: 'higher' },
    dim4x4: { name: '4x4 Matrices (220 Qs)', unit: '%', better: 'higher' },
    dim5x5: { name: '5x5 Matrices (220 Qs)', unit: '%', better: 'higher' },
  },
  stats: {
    signErrors: { name: 'Sign Errors', unit: 'count', better: 'lower' },
    hallucinations: { name: 'Hallucination Failures', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tc1 = tables.find((t) => /^Table\s*C\.1\b/i.test(t.caption.trim()));
    const tc2 = tables.find((t) => /^Table\s*C\.2\b/i.test(t.caption.trim()));
    const tc3 = tables.find((t) => /^Table\s*C\.3\b/i.test(t.caption.trim()));
    if (!tc1 || !tc2 || !tc3) throw new Error('linalg-bench: Tables C.1-C.3 not found');

    const tf3 = tables.find((t) => /^Table\s*F\.3\b/i.test(t.caption.trim()));
    const tg3 = tables.find((t) => /^Table\s*G\.3\b/i.test(t.caption.trim()));

    const signByKey = new Map<string, number>();
    if (tf3) {
      for (const r of tf3.rows.slice(1)) {
        const k = normColKey(r[0] ?? '');
        const v = firstNum(r[4]);
        if (k && k !== 'total' && v !== undefined) signByKey.set(k, v);
      }
    }
    const hallByKey = new Map<string, number>();
    if (tg3) {
      for (const r of tg3.rows.slice(1)) {
        const k = normColKey(r[0] ?? '');
        const v = firstNum(r[4]);
        if (k && k !== 'total' && v !== undefined) hallByKey.set(k, v);
      }
    }

    const extractTotals = (tbl: typeof tc1) => {
      const hdr = tbl.rows[0] ?? [];
      const totRow = tbl.rows.find((r) => /^Total\s+Correct$/i.test((r[0] ?? '').trim()));
      const map = new Map<string, number>();
      if (!totRow) return map;
      for (let ci = 3; ci < hdr.length; ci++) {
        const k = normColKey(hdr[ci] ?? '');
        const v = firstNum(totRow[ci]);
        if (k && v !== undefined) map.set(k, v);
      }
      return map;
    };

    const traces = new Map<string, Record<string, number>>();
    const recordTrace = (key: string, part: string, cell: string) => {
      const values = traces.get(key) ?? {};
      if (!/^(?:[0-9]|1[0-9]|20)$/.test(cell) || part in values) throw new Error('Invalid trace count for ' + key + ' ' + part);
      values[part] = Number(cell);
      traces.set(key, values);
    };
    for (const [size, table] of [[3, tc1], [4, tc2], [5, tc3]] as const) {
      const row = table.rows.find((r) => r[1] === 'Trace' && r[2] === '20');
      if (!row) throw new Error('Missing trace row for dimension ' + size);
      for (let i = 3; i < table.rows[0].length; i++) recordTrace(normColKey(table.rows[0][i]), 'trace' + size, row[i]);
    }
    // Appendix D uses abbreviated names for the nine models from A.3 other than o1.
    const formatKey: Record<string, string> = {
      Gemini: 'gemini-3.0-pro', 'Qwen 235B': 'qwen3-235b', DeepSeek: 'deepseek-v3',
      'GPT-5.2': 'gpt-5.2', Mistral: 'mistral-large', 'Claude 4.5': 'claude-4.5-sonnet',
      'GPT-4o': 'gpt-4o', Llama: 'llama-3.3-70b', 'Qwen2.5 72B': 'qwen2.5-72b',
    };
    for (const table of tables) {
      const number = table.caption.match(/^Table\s+D\.([1-4])\b/i)?.[1];
      if (!number || !/Format sensitivity/i.test(table.caption)) continue;
      const prefix = Number(number) < 3 ? 'trace4' : 'trace5';
      const row = table.rows.find((r) => r[0] === 'Trace' && r[1] === '20');
      if (!row) throw new Error('Missing format-specific trace row in D.' + number);
      for (let i = 2; i < row.length; i += 3) {
        const key = formatKey[table.rows[0][i]];
        if (!key || !traces.has(key)) throw new Error('Unknown Appendix D column ' + table.rows[0][i]);
        for (const [j, format] of ['LaTeX', 'List', 'Tabular'].entries()) recordTrace(key, prefix + format, row[i + j]);
      }
    }

    const m3 = extractTotals(tc1);
    const m4 = extractTotals(tc2);
    const m5 = extractTotals(tc3);

    const out: LeaderboardRow[] = [];
    for (const key of m3.keys()) {
      const c3 = m3.get(key);
      const c4 = m4.get(key);
      const c5 = m5.get(key);
      if (c3 === undefined || c4 === undefined || c5 === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[key] ?? key);
      const score = round(((c3 + c4 + c5) / 660) * 100, 2);
      const metrics: Record<string, number> = {
        ...traces.get(key),
        dim3x3: round((c3 / 220) * 100, 2),
        dim4x4: round((c4 / 220) * 100, 2),
        dim5x5: round((c5 / 220) * 100, 2),
      };
      const se = signByKey.get(key);
      const hf = hallByKey.get(key);
      if (se !== undefined) metrics.signErrors = se;
      if (hf !== undefined) metrics.hallucinations = hf;

      out.push({ model, score, metrics });
    }
    return out;
  },
};

export default board;
