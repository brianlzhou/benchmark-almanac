import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.22597';

const MODEL_MAP: Record<string, string> = {
  'Claude 3.5 Sonnet v2': 'Claude 3.5 Sonnet (October 2024)',
  'Qwen3-Coder-480B': 'Qwen3-Coder-480B-A35B-Instruct',
  'Qwen3-235B': 'Qwen3-235B-A22B',
  'Llama-3.3': 'Llama-3.3-70B-Instruct',
};

function parenPct(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.match(/\(([\d.]+)\)/);
  return m ? firstNum(m[1]) : undefined;
}

export default {
  benchmark: 'timemachine-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TimeMachine-bench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 12.`,
  headline: 'TimeMachine-bench-Verified pass@1 (%) across 100 Python dependency migration tasks from Table 2, with difficulty breakdowns in parts and prec@1 in stats.',
  parts: {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  },
  stats: {
    inputTokensM: { name: 'Verified total input tokens', unit: 'millions', better: 'lower' },
    outputTokensM: { name: 'Verified total output tokens', unit: 'millions', better: 'lower' },
    precAt1: { name: 'prec@1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /TimeMachine-bench-Verified/i.test(x.caption));
    if (!t) throw new Error('timemachine-bench: Table 2 not found');
    const totals = tables.find((x) => /^Table 12: Total token consumption.*TimeMachine-bench-Verified/.test(x.caption));
    if (!totals || totals.rows[0][1] !== '# Tokens (M)' || totals.rows[1].slice(1).join('/') !== 'Input/Output')
      throw new Error('timemachine-bench: missing Verified token totals');
    const usage = new Map<string, { inputTokensM: number; outputTokensM: number }>();
    for (const [label, input, output] of totals.rows.slice(2)) {
      // Section 4 lists just one Sonnet 4, with the order reversed in Table 12.
      const name = label === 'Claude 4 Sonnet' ? 'Claude Sonnet 4' : label;
      if (usage.has(name) || ![input, output].every((v) => /^\d+(?:\.\d+)?$/.test(v)))
        throw new Error('timemachine-bench: ambiguous usage row for ' + name);
      usage.set(name, { inputTokensM: Number(input), outputTokensM: Number(output) });
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      if (r[0]) open = r[0] === 'open-weight' ? true : r[0] === 'proprietary' ? false : undefined;
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const pass1 = firstNum(r[3]);
      if (pass1 === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const em = model.match(/^(.+?)\s*\((low|medium|high|xhigh)\)\s*$/i);
      if (em) {
        model = em[1].trim();
        setting = em[2].toLowerCase();
      }
      model = guardSnapshot(MODEL_MAP[model] ?? model);
      const tokens = usage.get(raw);
      if (!tokens) throw new Error('timemachine-bench: missing Verified token row for ' + raw);
      const metrics: Record<string, number> = { ...tokens };
      const prec = firstNum(r[4]);
      if (prec !== undefined) metrics.precAt1 = round(prec, 1);
      const easy = parenPct(r[6]);
      if (easy !== undefined) metrics.easy = round(easy, 1);
      const med = parenPct(r[7]);
      if (med !== undefined) metrics.medium = round(med, 1);
      const hard = parenPct(r[8]);
      if (hard !== undefined) metrics.hard = round(hard, 1);
      rows.push({
        model,
        score: round(pass1, 1),
        ...(open !== undefined ? { open } : {}),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`timemachine-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
