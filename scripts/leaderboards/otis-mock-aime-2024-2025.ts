// OTIS Mock AIME 2024-2025, evaluated by Epoch AI and read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'otis-mock-aime-2024-2025',
  url: 'https://epoch.ai/benchmarks/otis-mock-aime-2024-2025',
  feed: `${EPOCH_RUNS_FEED} (OTIS Mock AIME 2024-2025)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('OTIS Mock AIME 2024-2025'),
};

export default board;
