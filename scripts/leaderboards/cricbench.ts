import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.21877';

const FULL_MODELS = new Set(['GPT-5 Mini', 'DeepSeek V3', 'Claude Sonnet 4', 'Llama 3.1', 'Gemma 2']);

const MODEL_MAP: Record<string, string> = {
  'Llama 3.1': 'Llama-3.1-8B-Instruct',
  'Llama 3.1 (8B)': 'Llama-3.1-8B-Instruct',
  'Gemma 2': 'Gemma-2-9B-It',
  'Gemma 2 (9B)': 'Gemma-2-9B-It',
};

export default {
  benchmark: 'cricbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CricBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 3 and 6.`,
  headline: 'CricBench aggregate Data Match Accuracy (Agg DMA, %) under schema-only prompting from Table 6 for CricBench-Full models, with per-format DMA from Table 3 in parts and instance-weighted Execution Accuracy in stats (excluding stratified-subset CricBench-Sub models).',
  parts: {
    test: 'Test DMA',
    odi: 'ODI DMA',
    t20i: 'T20I DMA',
    ipl: 'IPL DMA',
  },
  stats: {
    execAcc: { name: 'Weighted Execution Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Cross-format performance/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /aggregate performance/i.test(x.caption));
    if (!t3 || !t6) throw new Error('cricbench: Table 3 or Table 6 not found');

    const normKey = (s: string) => s.replace(/\s*\(\d+B\)\s*$/i, '').trim();
    const t3Map = new Map<string, { test?: number; odi?: number; t20i?: number; ipl?: number; execAcc?: number }>();
    let inSub = false;
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (/^CricBench-Sub/i.test(raw)) { inSub = true; continue; }
      if (/^CricBench-Full/i.test(raw)) { inSub = false; continue; }
      if (inSub || !raw || isRefRow(raw)) continue;
      const n1 = firstNum(r[1]), ex1 = firstNum(r[2]), d1 = firstNum(r[3]);
      const n2 = firstNum(r[4]), ex2 = firstNum(r[5]), d2 = firstNum(r[6]);
      const n3 = firstNum(r[7]), ex3 = firstNum(r[8]), d3 = firstNum(r[9]);
      const n4 = firstNum(r[10]), ex4 = firstNum(r[11]), d4 = firstNum(r[12]);
      const entry: { test?: number; odi?: number; t20i?: number; ipl?: number; execAcc?: number } = {};
      if (d1 !== undefined) entry.test = round(d1, 1);
      if (d2 !== undefined) entry.odi = round(d2, 1);
      if (d3 !== undefined) entry.t20i = round(d3, 1);
      if (d4 !== undefined) entry.ipl = round(d4, 1);
      if (n1 && n2 && n3 && n4 && ex1 !== undefined && ex2 !== undefined && ex3 !== undefined && ex4 !== undefined) {
        entry.execAcc = round((n1 * ex1 + n2 * ex2 + n3 * ex3 + n4 * ex4) / (n1 + n2 + n3 + n4), 1);
      }
      t3Map.set(normKey(raw), entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t6.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || !FULL_MODELS.has(raw)) continue;
      const agg = firstNum(r[4]);
      if (agg === undefined) continue;
      const extra = t3Map.get(normKey(raw)) ?? {};
      const metrics: Record<string, number> = {};
      if (extra.test !== undefined) metrics.test = extra.test;
      if (extra.odi !== undefined) metrics.odi = extra.odi;
      if (extra.t20i !== undefined) metrics.t20i = extra.t20i;
      if (extra.ipl !== undefined) metrics.ipl = extra.ipl;
      if (extra.execAcc !== undefined) metrics.execAcc = extra.execAcc;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(agg, 1),
        metrics,
      });
    }
    if (rows.length !== 5) throw new Error(`cricbench: expected 5 CricBench-Full rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
