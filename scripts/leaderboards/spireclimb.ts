// Epoch AI SpireClimb overall win rate, read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'spireclimb',
  url: 'https://epoch.ai/benchmarks/spireclimb',
  feed: `${EPOCH_RUNS_FEED} (SpireClimb)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('SpireClimb'),
};

export default board;
