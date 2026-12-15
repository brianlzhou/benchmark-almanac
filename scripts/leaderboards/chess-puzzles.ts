// Epoch AI Chess Puzzles benchmark, read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'chess-puzzles',
  url: 'https://epoch.ai/benchmarks/chess-puzzles',
  feed: `${EPOCH_RUNS_FEED} (Chess Puzzles)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('Chess Puzzles'),
};

export default board;
