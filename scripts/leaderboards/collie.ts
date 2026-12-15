// COLLIE evaluates constrained text generation across word, sentence, paragraph, and passage-level constraints.
// Reads Table 2 (0-shot and 1-shot constraint satisfaction %) from the COLLIE arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2307.08689';

const board: Leaderboard = {
  benchmark: 'collie',
  url: 'https://arxiv.org/abs/2307.08689',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.includes('GPT-3.5') && t[0]?.includes('GPT-4') && t.some((r) => /0-shot/i.test(r[0] ?? '')));
    if (!table) throw new Error('COLLIE Table 2 missing');
    const models = table[0].slice(1).map((m) => m.trim());
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const setting = r[0]?.trim();
      if (!setting) continue;
      models.forEach((model, i) => {
        const score = num(r[i + 1]);
        if (model && score !== undefined) rows.push({ model, setting, score });
      });
    }
    return checked(rows, 4);
  },
};

export default board;
