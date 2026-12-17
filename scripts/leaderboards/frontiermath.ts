// Original private FrontierMath, exact February 2025 task identifier. Never mix the v2 or public task sets.
import type { Leaderboard } from './types.ts';
import { EPOCH_RUNS_FEED, EPOCH_SCORE_STATS, epochRunRows, epochSupplement } from '../lib/boards/epoch-runs.ts';
const board: Leaderboard = {
  benchmark: 'frontiermath',
  url: 'https://epoch.ai/frontiermath',
  feed: `${EPOCH_RUNS_FEED} (FrontierMath-2025-02-28-Private)`,
  terms: 'Epoch AI publishes its benchmark data under CC BY 4.0; the Almanac credits and links Epoch AI.',
  stats: EPOCH_SCORE_STATS,
  async fetchWithTables(_resolve, retrieved) {
    return { rows: await this.fetch(), tables: await epochSupplement('frontiermath', retrieved) };
  },
  fetch: () => epochRunRows('FrontierMath-2025-02-28-Private'),
};
export default board;
