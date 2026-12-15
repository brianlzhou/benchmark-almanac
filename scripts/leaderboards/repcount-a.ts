// Thinking Machines RepCount-A: online visual counting off-by-one chart from the Interaction Models blog post.
import type { Leaderboard } from './types.ts';
import { tmInteractionBarRows, TM_INTERACT_URL, TM_TERMS } from '../lib/boards/lb-ps-tm.ts';

const board: Leaderboard = {
  benchmark: 'repcount-a',
  static: 'paper',
  url: TM_INTERACT_URL,
  feed: `${TM_INTERACT_URL} (RepCount-A bar chart)`,
  terms: TM_TERMS,
  fetch: () => tmInteractionBarRows('RepCount-A'),
};

export default board;
