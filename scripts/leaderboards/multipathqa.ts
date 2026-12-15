import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2511.19652';

const PARTS_COLS: [number, string, string][] = [
  [2, 'tcga', 'TCGA'],
  [3, 'gtex', 'GTEx'],
  [4, 'panda', 'PANDA'],
  [5, 'sbVqa', 'SlideBench VQA'],
  [6, 'expertVqa', 'Expert VQA'],
];

function parseEntry(rawModel: string, rawMode: string): { model: string; harness?: string; setting?: string; trials?: number } {
  if (/^GIANT GPT-5 x5$/i.test(rawModel)) {
    return { model: 'GPT-5', harness: 'GIANT', setting: '5-run aggregation', trials: 5 };
  }
  if (/^GIANT GPT-5$/i.test(rawModel)) {
    return { model: 'GPT-5', harness: 'GIANT' };
  }
  if (/^GIANT GPT-4o$/i.test(rawModel)) {
    return { model: guardSnapshot('GPT-4o'), harness: 'GIANT' };
  }
  if (/^GIANT Qwen3$/i.test(rawModel)) {
    return { model: 'Qwen3-VL-235B-A22B (variant unspecified)', harness: 'GIANT' };
  }
  const setting = /^Patch$/i.test(rawMode) ? 'random 30 patches' : /^Thumb$/i.test(rawMode) ? 'thumbnail' : undefined;
  let model = rawModel;
  if (/^Qwen3-VL-235B$/i.test(rawModel)) model = 'Qwen3-VL-235B-A22B (variant unspecified)';
  else if (/^MedGemma 1\.5$/i.test(rawModel)) model = 'MedGemma 1.5 4B';
  else model = guardSnapshot(rawModel);
  return { model, ...(setting ? { setting } : {}) };
}

export default {
  benchmark: 'multipathqa',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiPathQA (arXiv:${ARXIV}) HTML Table 2, arXiv.org perpetual non-exclusive license.`,
  headline: 'MultiPathQA unweighted mean accuracy (%) across TCGA, GTEx, PANDA, SlideBench VQA, and Expert VQA from Table 2, with per-benchmark scores in parts and GIANT agent runs recorded under harness.',
  parts: Object.fromEntries(PARTS_COLS.map(([, k, n]) => [k, { name: n, group: 'Task' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Performance on WSI benchmarks/i.test(x.caption));
    if (!t) throw new Error('multipathqa: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawModel = (r[0] ?? '').trim();
      const rawMode = (r[1] ?? '').trim();
      if (!rawModel || !rawMode) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS_COLS) {
        const v = firstNum(r[col]);
        if (v !== undefined) {
          const rv = round(v, 1);
          metrics[key] = rv;
          vals.push(rv);
        }
      }
      if (vals.length !== 5) continue;
      const parsed = parseEntry(rawModel, rawMode);
      rows.push({
        ...parsed,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`multipathqa: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
