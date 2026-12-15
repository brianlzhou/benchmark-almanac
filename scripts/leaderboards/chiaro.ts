import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.03394';

export default {
  benchmark: 'chiaro',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Chiaro (arXiv:${ARXIV}) HTML Table 4.`,
  headline: 'Chiaro full 1,000-sentence dual-perspective opposing emotion inference Macro-F1 (%) from Table 4.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /1,000-sentence/i.test(x.caption));
    if (!t) throw new Error('chiaro: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /model mean/i.test(name)) continue;
      const f1 = firstNum(r[1]);
      if (f1 === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(f1, 1) });
    }
    if (rows.length < 6) throw new Error(`chiaro: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
