import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.38926';

export default {
  benchmark: 'onescene-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OneScene-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'Plain unweighted mean accuracy (%) across OneScene-Bench Complete, Subset, Complementary counting, Consistency, and Spatial Reasoning metrics from Table 1.',
  parts: {
    complete: 'Counting Complete',
    subset: 'Counting Subset',
    complementary: 'Counting Complementary',
    consistency: 'Consistency',
    spatialReasoning: 'Spatial Reasoning',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /OneScene-Bench/i.test(x.caption));
    if (!t) throw new Error('onescene-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[1] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const vals = [2, 3, 4, 5, 6].map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      rows.push({
        model: guardSnapshot(name),
        score: round(nums.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: {
          complete: round(nums[0], 1),
          subset: round(nums[1], 1),
          complementary: round(nums[2], 1),
          consistency: round(nums[3], 1),
          spatialReasoning: round(nums[4], 1),
        },
      });
    }
    if (rows.length < 10) throw new Error(`onescene-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
