import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.18092';

export default {
  benchmark: 'lifesearch',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LifeSearch (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'LifeSearch overall deep-research task score (%) across 203 Chinese and English web synthesis tasks from Table 4.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /LifeSearch/i.test(x.caption));
    if (!t) throw new Error('lifesearch: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[8]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 10) throw new Error(`lifesearch: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
