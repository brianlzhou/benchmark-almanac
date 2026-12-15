import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.12402';

export default {
  benchmark: 'spacecast-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpaceCast-Bench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'SpaceCast-Bench overall spatial prediction accuracy (%) across 3,862 questions and 16 task types from Table 1.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /SpaceCast-Bench/i.test(x.caption));
    if (!t) throw new Error('spacecast-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[2]);
      if (ov === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(ov, 1) });
    }
    if (rows.length < 18) throw new Error(`spacecast-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
