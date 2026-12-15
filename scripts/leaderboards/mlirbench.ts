import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.14881';

export default {
  benchmark: 'mlirbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MLIRBench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'Plain unweighted mean MLIR semantic-equivalence accuracy (%) across mutation levels L1 to L5 combining linalg and torch from Table 4.',
  parts: {
    l1: 'L1',
    l2: 'L2',
    l3: 'L3',
    l4: 'L4',
    l5: 'L5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /mutation level/i.test(x.caption));
    if (!t) throw new Error('mlirbench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const vals = [1, 2, 3, 4, 5].map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      rows.push({
        model: guardSnapshot(name),
        score: round(nums.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: {
          l1: round(nums[0], 2),
          l2: round(nums[1], 2),
          l3: round(nums[2], 2),
          l4: round(nums[3], 2),
          l5: round(nums[4], 2),
        },
      });
    }
    if (rows.length < 7) throw new Error(`mlirbench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
