// Text-Based Adventure AI Competition 2018 evaluates interactive-fiction agents on 20 unseen adventure games with a 1,000-step default budget.
// Table I reports mean and standard deviation of % completion and % non-zero score games for 4 named agents across 100, 1,000 and 10,000 step budgets (7 rows, skipping RandomAgent).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1808.01262';

const board: Leaderboard = {
  benchmark: 'text-based-adventure-ai-competition-2018',
  static: 'paper',
  url: 'https://arxiv.org/abs/1808.01262',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1808.01262 with robots.txt allowing HTML access.',
  stats: {
    completionSd: { name: 'Completion SD', unit: '%', better: 'lower' },
    nonZero: { name: 'Non-zero score games', unit: '%', better: 'higher' },
    nonZeroSd: { name: 'Non-zero score games SD', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Agent' && g[0]?.[1] === '% completion' && g[0]?.[3] === '% non-zero');
    if (!t) throw new Error('Text-Based Adventure AI Competition 2018 Table I not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw || /^RandomAgent$/i.test(raw)) continue;
      let model = raw.replace(/\(\s*/g, '(').replace(/\s*\)/g, ')');
      let setting = '1,000 steps';
      const stepMatch = model.match(/\s*\((100 steps|10k steps)\)$/i);
      if (stepMatch) {
        model = model.replace(stepMatch[0], '').trim();
        setting = stepMatch[1].toLowerCase() === '10k steps' ? '10,000 steps' : '100 steps';
      }
      const score = num(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const completionSd = num(r[2]);
      const nonZero = num(r[3]);
      const nonZeroSd = num(r[4]);
      if (completionSd !== undefined) metrics.completionSd = completionSd;
      if (nonZero !== undefined) metrics.nonZero = nonZero;
      if (nonZeroSd !== undefined) metrics.nonZeroSd = nonZeroSd;
      rows.push({ model, setting, score, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
