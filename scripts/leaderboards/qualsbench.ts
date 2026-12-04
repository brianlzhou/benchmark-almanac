// QualsBench (Quadrillion, hosted on Kaggle Benchmarks) evaluates autonomous computational research
// agents on 160 tasks (80 public, 80 private). Headline scores use public Elo with timeouts dropped,
// with uneven 95% confidence intervals, timeout-as-loss Elo, and median API cost per attempt.
import type { Leaderboard } from './types.ts';
import { kaggleFeed, kaggleRowsWithBounds, KAGGLE_TERMS } from './kaggle-game-arena.ts';

const OWNER = 'quadrillion-ai';
const SLUG = 'qualsbench';

const board: Leaderboard = {
  benchmark: 'qualsbench',
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  stats: {
    timeoutLoss: { name: 'Public Elo (timeouts as losses)', unit: 'elo', better: 'higher' },
    cost: { name: 'Median API cost per attempt', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const rows = await kaggleRowsWithBounds(OWNER, SLUG, 'Public (Timeout-Dropped)', 1, {
      timeoutLoss: { task: 'Public (Timeout-Loss)' },
      medianCost: { task: 'Cost' },
    });
    if (rows.length < 5) throw new Error(`QualsBench returned only ${rows.length} rows`);
    return rows.map((r) => {
      const { medianCost, ...restMetrics } = r.metrics ?? {};
      return {
        ...r,
        ...(medianCost !== undefined ? { cost: medianCost } : {}),
        ...(Object.keys(restMetrics).length ? { metrics: restMetrics } : { metrics: undefined }),
      };
    });
  },
};
export default board;
