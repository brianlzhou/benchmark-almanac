// Epoch AI Mystery Game Puzzles, read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'mystery-game-puzzles',
  url: 'https://epoch.ai/benchmarks/mystery-game-puzzles',
  feed: `${EPOCH_RUNS_FEED} (Mystery Game Puzzles)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('Mystery Game Puzzles'),
};

export default board;
