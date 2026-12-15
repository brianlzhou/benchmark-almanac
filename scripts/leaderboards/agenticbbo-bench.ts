import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.12183';

export default {
  benchmark: 'agenticbbo-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgenticBBO-Bench (arXiv:${ARXIV}) HTML five-task challenge table.`,
  headline: 'Plain unweighted mean normalized optimization score (%) across HPO, DBTune, Median1, BBOB, and BBOPlace from the frontier models five-task table (reported 0 to 1 values scaled to percent).',
  parts: {
    hpo: 'HPO',
    dbtune: 'DBTune',
    median1: 'Median1',
    bbob: 'BBOB',
    bboplace: 'BBOPlace',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Frontier models/i.test(x.caption) && /DBTune/i.test((x.rows[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('agenticbbo-bench: five-task table not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /reference$/i.test(name)) continue;
      const vals = [1, 2, 3, 4, 5].map((c) => firstNum(r[c]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = (vals as number[]).map(toPct);
      rows.push({
        model: guardSnapshot(name),
        score: round(nums.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: {
          hpo: nums[0],
          dbtune: nums[1],
          median1: nums[2],
          bbob: nums[3],
          bboplace: nums[4],
        },
      });
    }
    if (rows.length < 5) throw new Error(`agenticbbo-bench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
