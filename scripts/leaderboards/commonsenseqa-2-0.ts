// CommonsenseQA 2.0 tests yes/no commonsense reasoning created through adversarial gamification.
// Reads Table 4 (standard) and Table 5 (with Google search snippets) from the CSQA2 arXiv HTML paper, using Test accuracy (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2201.05320';

const board: Leaderboard = {
  benchmark: 'commonsenseqa-2-0',
  url: 'https://arxiv.org/abs/2201.05320',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  aliases: {
    'GPT-3': 'gpt-3-175b-davinci',
  },
  stats: {
    dev: { name: 'Dev accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    const t4 = all.find((t) => t[0]?.join('|') === '|Dev|Test' && t.some((r) => r[0] === 'GPT-3'));
    const t5 = all.find((t) => t[0]?.join('|') === '|Dev|Test' && t.some((r) => /k=1/.test(r[0] ?? '')));
    if (!t4) throw new Error('CommonsenseQA 2.0 Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t4.slice(1)) {
      const model = r[0]?.trim();
      const dev = num(r[1]);
      const test = num(r[2]);
      if (!model || /^human$/i.test(model) || test === undefined) continue;
      rows.push({ model, score: test, ...(dev !== undefined ? { metrics: { dev } } : {}) });
    }
    if (t5) {
      for (const r of t5.slice(1)) {
        const raw = r[0]?.trim() ?? '';
        const m = raw.match(/^(.+?)\s*\(\s*(k=\d+)\s*\)$/);
        const dev = num(r[1]);
        const test = num(r[2]);
        if (!m || test === undefined) continue;
        rows.push({
          model: m[1].trim(),
          setting: `Google snippets (${m[2]})`,
          score: test,
          ...(dev !== undefined ? { metrics: { dev } } : {}),
        });
      }
    }
    return checked(rows, 5);
  },
};

export default board;
