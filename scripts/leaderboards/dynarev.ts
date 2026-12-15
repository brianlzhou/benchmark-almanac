// DynaRev evaluates web agents when user instructions change dynamically mid-task.
// Table 2 reports overall constraint satisfaction score (0 to 1), full task success rate, responsiveness (WRA) and efficiency metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.40133';

const board: Leaderboard = {
  benchmark: 'dynarev',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.40133',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.40133 with robots.txt allowing HTML access.',
  aliases: {
    'Claude-Opus-5-5': 'claude-opus-5-5',
  },
  stats: {
    successRate: { name: 'Full task success rate', unit: '%', better: 'higher' },
    mffr: { name: 'Mean first-failure round', unit: 'score', better: 'higher' },
    wra: { name: 'Weighted revision adaptation', unit: '%', better: 'higher' },
    ceSteps: { name: 'Step cost-efficiency', unit: 'score', better: 'higher' },
    ceTokens: { name: 'Token cost-efficiency', unit: 'score', better: 'higher' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Correctness' && g[1]?.[0] === 'Model' && g[1]?.[1]?.includes('Score'));
    if (!t) throw new Error('DynaRev Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['successRate', 2], ['mffr', 3], ['wra', 4], ['ceSteps', 5], ['ceTokens', 6], ['steps', 7],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
