// EPIC-KITCHENS-100 action recognition tests verb, noun and combined action classification in egocentric kitchen videos.
// Table 3 reports Overall Top-1 and Top-5 accuracy plus Unseen Participants and Tail Classes on the Test split for five baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2006.13256';

const board: Leaderboard = {
  benchmark: 'epic-kitchens-100-action-recognition',
  static: 'paper',
  url: 'https://arxiv.org/abs/2006.13256',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2006.13256 with robots.txt allowing HTML access.',
  parts: {
    verbTop1: { name: 'Verb top-1', unit: '%', better: 'higher' },
    nounTop1: { name: 'Noun top-1', unit: '%', better: 'higher' },
    unseenActionTop1: { name: 'Unseen participants action top-1', unit: '%', better: 'higher' },
    tailActionTop1: { name: 'Tail classes action top-1', unit: '%', better: 'higher' },
  },
  stats: {
    actionTop5: { name: 'Action top-5 accuracy', unit: '%', better: 'higher' },
    verbTop5: { name: 'Verb top-5 accuracy', unit: '%', better: 'higher' },
    nounTop5: { name: 'Noun top-5 accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[2]?.[0] === 'Split' && g[2]?.[1] === 'Baseline' && g[2]?.[4] === 'Act.' && g.some((r) => r[0] === 'Test'));
    if (!t) throw new Error('EPIC-KITCHENS-100 Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      if ((r[0] ?? '').trim() !== 'Test') continue;
      const model = (r[1] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      const score = num(r[4]);
      if (!model || /^Chance$/i.test(model) || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['verbTop1', 2], ['nounTop1', 3], ['verbTop5', 5], ['nounTop5', 6], ['actionTop5', 7], ['unseenActionTop1', 10], ['tailActionTop1', 13],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, setting: 'Test split', score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
