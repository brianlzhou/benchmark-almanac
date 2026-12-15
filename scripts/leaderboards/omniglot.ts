// Omniglot evaluates one-shot handwritten character classification across held-out alphabets.
// Table 1 of the 3-year progress report lists one-shot error rates (%) across four standard and augmented settings for 10 models (skipping Humans), converted to accuracy (100 minus error).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1902.03477';
const r1 = (v: number) => Math.round(v * 10) / 10;

const SETTINGS: [number, string][] = [
  [1, 'Original within-alphabet'],
  [2, 'Original within-alphabet (minimal)'],
  [3, 'Augmented within-alphabet'],
  [4, 'Augmented between-alphabet'],
];

const board: Leaderboard = {
  benchmark: 'omniglot',
  static: 'paper',
  url: 'https://arxiv.org/abs/1902.03477',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1902.03477 with robots.txt allowing HTML access.',
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g.some((r) => r[0] === 'BPL') && g.some((r) => r[0] === 'Prototypical Net'));
    if (!t) throw new Error('Omniglot Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(background set|#|2015|2016|Humans)/i.test(model)) continue;
      for (const [col, setting] of SETTINGS) {
        const err = num((r[col] ?? '').replace(/\*/g, ''));
        if (err === undefined) continue;
        rows.push({
          model,
          setting,
          score: r1(100 - err),
        });
      }
    }
    return checked(rows, 17);
  },
};

export default board;
