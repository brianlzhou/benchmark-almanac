// Epoch AI Earthborne Rangers Benchmark (EBR-bench), read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'ebr-bench',
  url: 'https://epoch.ai/benchmarks/ebr-bench',
  feed: `${EPOCH_RUNS_FEED} (EBR-bench)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('EBR-bench'),
};

export default board;
