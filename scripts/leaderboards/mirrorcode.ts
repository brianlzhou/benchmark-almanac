// MirrorCode (Epoch AI and METR), read from Epoch's live run export.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, EPOCH_TERMS, epochRunRows } from '../lib/boards/epoch-runs.ts';

const board: Leaderboard = {
  benchmark: 'mirrorcode',
  url: 'https://epoch.ai/benchmarks/mirrorcode',
  feed: `${EPOCH_RUNS_FEED} (MirrorCode)`,
  terms: EPOCH_TERMS,
  stats: EPOCH_SCORE_STATS,
  fetch: () => epochRunRows('MirrorCode'),
};

export default board;
