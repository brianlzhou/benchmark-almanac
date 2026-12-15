// Vals AI CUA-Bench Work (computer-use desktop office tasks), read via Vals AI's shared page/chart reader.
import type { Leaderboard } from './types.ts';
import { VALS_LATENCY_CHART, VALS_STATS, VALS_TERMS, valsPage } from './vals-index.ts';
import { VALS_DETAILS_STATS, valsDetails } from '../lib/boards/vals-details.ts';

const SLUG = 'cua_work';
const URL = valsPage(SLUG);

const board: Leaderboard = {
  benchmark: 'cua-bench-work',
  url: URL,
  feed: URL,
  terms: VALS_TERMS,
  chart: VALS_LATENCY_CHART,
  stats: { ...VALS_STATS, ...VALS_DETAILS_STATS },
  fetch() {
    return valsDetails(board, SLUG);
  },
};

export default board;
