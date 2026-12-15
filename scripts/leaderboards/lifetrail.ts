import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'lifetrail',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.09085',
  feed: 'https://arxiv.org/html/2612.09085',
  terms: 'Table S4 from the LifeTrail paper (arXiv:2612.09085, CC BY 4.0).',
  headline: 'Accuracy on LifeTrail-Hard with Agentic RAG across reasoning effort settings.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.09085');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+S4\b/i.test(t.caption) && /LifeTrail-Hard/i.test(t.caption));
    if (!tbl) throw new Error('LifeTrail Table S4 not found');
    const efforts = ['Off', 'Low', 'Medium', 'High', 'XHigh', 'Max'];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      // Pick the best effort setting (and emit each non-dash effort cleanly)
      for (let i = 0; i < efforts.length; i++) {
        const sc = firstNum(r[i + 1]);
        if (sc === undefined) continue;
        rows.push({
          model: guardSnapshot(name),
          setting: efforts[i],
          score: sc,
        });
      }
    }
    return rows;
  },
};

export default board;
