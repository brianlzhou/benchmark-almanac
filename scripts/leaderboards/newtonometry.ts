// Newtonometry (Surge AI): percentage score on the primary live scientific investigation leaderboard.
// Nearby previews for other benchmarks are excluded by the shared page parser.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { SURGE_TERMS, SURGE_ALIASES, surgeRows } from '../lib/boards/surgehq.ts';

const PAGE = 'https://surgehq.ai/benchmarks/newtonometry';

const board: Leaderboard = {
  benchmark: 'newtonometry',
  url: PAGE,
  feed: PAGE,
  terms: SURGE_TERMS,
  aliases: SURGE_ALIASES,
  fetch: async () => surgeRows(await fetchText(PAGE)),
};
export default board;
