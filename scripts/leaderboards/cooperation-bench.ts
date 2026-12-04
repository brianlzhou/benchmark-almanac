// Cooperation Bench: Scale's board has one table of coding-agent runs across 75 dynamic workplace tasks
// inside a simulated property-management company. Scores are task completion rates in percent.
import type { Leaderboard } from './types.ts';
import { SCALE_ALIASES, SCALE_TERMS, fetchScaleEntries, scaleFeed, scaleRows, scaleUrl } from '../lib/scale.ts';

const PAGE = scaleUrl('cooperation-bench');

const board: Leaderboard = {
  benchmark: 'cooperation-bench',
  harnesses: 'system',
  url: PAGE,
  feed: scaleFeed(PAGE),
  terms: SCALE_TERMS,
  aliases: {
    ...SCALE_ALIASES,
    'Ergo 1.0': 'amazon-ergo',
  },
  fetch: async () => scaleRows(await fetchScaleEntries(PAGE)),
};
export default board;
