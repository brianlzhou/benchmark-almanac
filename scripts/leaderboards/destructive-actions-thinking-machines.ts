// Thinking Machines Destructive actions (Internal): alignment tables from Inkling 2 Small and Inkling 2 Mini posts (lower is better).
import type { Leaderboard } from './types.ts';
import { TM_TERMS } from '../lib/boards/lb-ps-tm.ts';
import { alignmentRows, ALIGNMENT_STATS } from './misbehavior-thinking-machines.ts';

const PAGE = 'https://thinkingmachines.ai/news/inkling-2-small/';

const board: Leaderboard = {
  benchmark: 'destructive-actions-thinking-machines',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} and https://thinkingmachines.ai/news/inkling-2-mini/ (Alignment tables)`,
  terms: TM_TERMS,
  stats: ALIGNMENT_STATS,
  fetch: () => alignmentRows('Destructive actions (Internal)'),
};

export default board;
