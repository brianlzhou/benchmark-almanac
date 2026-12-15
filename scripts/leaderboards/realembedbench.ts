import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.11469';

export default {
  benchmark: 'realembedbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RealEmbedBench (arXiv:${ARXIV}) HTML Table VIII.`,
  headline: 'Plain unweighted mean score (%) across all eight embedded software engineering tasks in Table VIII (reported 0 to 1 values scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE VIII\b/i.test(x.caption) && /CodeGen/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('realembedbench: Table VIII not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const vals = [1, 2, 3, 4, 5, 6, 7, 8].map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = (vals as number[]).map(toPct);
      rows.push({
        model: guardSnapshot(name),
        score: round(nums.reduce((a, b) => a + b, 0) / 8, 2),
      });
    }
    if (rows.length < 5) throw new Error(`realembedbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
