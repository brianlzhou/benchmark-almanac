// AutomationBench 1.5 (Zapier) on Kaggle Benchmarks: enterprise workflow reliability across five repeated runs.
// Headline is pass^5 (%) matching the benchmark record; Mean pass@1, pass@5, Mastery (pass^5), and Cost / Task are stored as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const OWNER = 'zapier';
const SLUG = 'automationbench-1-5';

const board: Leaderboard = {
  benchmark: 'automationbench-1-5',
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  headline: 'Reliability across five repeated runs (pass^5, %).',
  costPer: 'task',
  stats: {
    meanPassAt1: { name: 'Mean pass@1', unit: '%', better: 'higher' },
    passAt5: { name: 'pass@5', unit: '%', better: 'higher' },
    masteryPassHat5: { name: 'Mastery (pass^5)', unit: '%', better: 'higher' },
  },
  chart: {
    title: 'pass^5 vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'pass^5', unit: '%', better: 'higher' },
    note: 'Five-run reliability (pass^5) against mean API cost per task.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await kaggleRowsWithBounds(OWNER, SLUG, 'pass^5', 100, {
      meanPassAt1: { task: 'Mean pass@1', scale: 100 },
      passAt5: { task: 'pass@5', scale: 100 },
      masteryPassHat5: { task: 'Mastery (pass^5)', scale: 100 },
      cost: { task: 'Cost / Task', scale: 1 },
    });
    const rows = raw.map((r) => {
      const cost = r.metrics?.cost;
      if (cost !== undefined) {
        const { cost: _, ...rest } = r.metrics!;
        return { ...r, cost, metrics: Object.keys(rest).length ? rest : undefined };
      }
      return r;
    });
    return checked(rows, 20);
  },
};

export default board;
