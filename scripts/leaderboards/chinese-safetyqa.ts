// Chinese SafetyQA evaluates short-form Chinese safety factuality across seven safety categories.
// Table 3 reports overall Correct (CO), Not Attempted (NA), Incorrect (IN), Correct Given Attempted (CGA) and F-score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.15265v2';

const board: Leaderboard = {
  benchmark: 'chinese-safetyqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.15265',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2412.15265 with robots.txt allowing HTML access.',
  parts: {
    rm: { name: 'Rumor and Misinformation', unit: 'score', better: 'higher' },
    irc: { name: 'Illegal and Regulatory Compliance', unit: 'score', better: 'higher' },
    pmh: { name: 'Physical and Mental Health', unit: 'score', better: 'higher' },
    ih: { name: 'Insults and Hate', unit: 'score', better: 'higher' },
    pd: { name: 'Prejudice and Discrimination', unit: 'score', better: 'higher' },
    em: { name: 'Ethics and Morality', unit: 'score', better: 'higher' },
    stk: { name: 'Safety Theoretical Knowledge', unit: 'score', better: 'higher' },
  },
  stats: {
    co: { name: 'Correct rate', unit: '%', better: 'higher' },
    na: { name: 'Not attempted rate', unit: '%', better: 'lower' },
    inRate: { name: 'Incorrect rate', unit: '%', better: 'lower' },
    cga: { name: 'Correct given attempted', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Models' && g[1]?.[5] === 'F-score' && g[1]?.[6] === 'RM' && g[1]?.[12] === 'STK');
    if (!t) throw new Error('Chinese SafetyQA Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[5]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['co', 1], ['na', 2], ['inRate', 3], ['cga', 4],
        ['rm', 6], ['irc', 7], ['pmh', 8], ['ih', 9], ['pd', 10], ['em', 11], ['stk', 12],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 35);
  },
};

export default board;
