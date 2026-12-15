// MATH Level 5 subset, evaluated by Epoch AI and read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'math-level-5',
  host: 'Epoch AI',
  url: 'https://epoch.ai/benchmarks/math-level-5',
  feed: `${EPOCH_RUNS_FEED} (MATH level 5)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('MATH level 5'),
};

export default board;
