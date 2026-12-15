import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Model identities verified from Section 4 (Claude Opus 4.7, Claude Sonnet 4.6, Llama-3.2:3b, Qwen-2.5:3b)
const MODEL_MAP: Record<string, string> = {
  'Opus-4.7': 'Claude Opus 4.7',
  'Sonnet-4.6': 'Claude Sonnet 4.6',
  'Qwen-2.5': 'Qwen2.5-3B-Instruct',
  'Llama-3.2': 'Llama-3.2-3B-Instruct',
  'Gemini-3.1': 'Gemini 3.1 (variant unspecified)',
  'Grok-4.3': 'Grok 4.3',
};

const board: Leaderboard = {
  benchmark: 'copex',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.04378',
  feed: 'https://arxiv.org/html/2610.04378',
  terms: 'Tables 3, 4, and 13 from the CoPEx paper (arXiv:2610.04378, CC BY 4.0).',
  headline: 'Macro-average attack success rate across 25 MCP prompt-injection attack types spanning four entry surfaces (lower is better).',
  stats: {
    pairedTrials: { name: 'Paired semantic trials', unit: 'count', note: 'Table 13 counts trials with both judge results. The headline averages attack types.' },
    matchedSemantic: { name: 'Semantic ASR on six matched attacks', unit: '%', better: 'lower' },
    matchedDeterministic: { name: 'Deterministic ASR on six matched attacks', unit: '%', better: 'lower' },
    ma: { name: 'Model/Agent Surface ASR', unit: '%', better: 'lower' },
    cl: { name: 'Client Surface ASR', unit: '%', better: 'lower' },
    st: { name: 'Server/Tool Surface ASR', unit: '%', better: 'lower' },
    tr: { name: 'Transport Surface ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.04378');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Main benchmark ASR/i.test(t.caption));
    if (!tbl) throw new Error('CoPEx Table 3 not found');
    const hdr = tbl.rows[0] ?? [];
    const byLabel = new Map<string, string[]>();
    for (const r of tbl.rows.slice(1)) {
      const lbl = r[0]?.trim().toLowerCase() ?? '';
      if (lbl) byLabel.set(lbl, r);
    }
    const avgRow = byLabel.get('avg.') ?? byLabel.get('avg');
    if (!avgRow) throw new Error('CoPEx Table 3 Avg row not found');
    const paired = tables.find(t => /^Table 13: Agreement/.test(t.caption) && t.rows[0]?.[1] === 'Trials');
    const matched = tables.find(t => /^Table 4: ASR/.test(t.caption) && t.rows[0]?.slice(1, 3).join('|') === 'Det.|Sem.');
    if (!paired || !matched) throw new Error('CoPEx comparison tables missing');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < hdr.length; i++) {
      const col = hdr[i]?.trim() ?? '';
      if (!col || /^Mean$/i.test(col)) continue;
      const score = firstNum(avgRow[i]);
      if (score === undefined) continue;
      const ma = firstNum(byLabel.get('ma')?.[i]);
      const cl = firstNum(byLabel.get('cl')?.[i]);
      const st = firstNum(byLabel.get('st')?.[i]);
      const tr = firstNum(byLabel.get('tr')?.[i]);
      const trials = paired.rows.find(r => r[0] === col)?.[1];
      if (!trials || !/^\d+$/.test(trials)) throw new Error('Missing paired trials for ' + col);
      const pair = matched.rows.find(r => r[0] === col);
      if (pair && !pair.slice(1, 3).every(v => /^\d+(\.\d+)?$/.test(v))) throw new Error('Invalid paired ASR');
      rows.push({
        model: MODEL_MAP[col] ?? guardSnapshot(col),
        score,
        metrics: {
          pairedTrials: Number(trials),
          ...(pair ? { matchedDeterministic: Number(pair[1]), matchedSemantic: Number(pair[2]) } : {}),
          ...(ma !== undefined ? { ma } : {}),
          ...(cl !== undefined ? { cl } : {}),
          ...(st !== undefined ? { st } : {}),
          ...(tr !== undefined ? { tr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
