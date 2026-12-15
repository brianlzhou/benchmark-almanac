// Thinking Machines ProactiveVideoQA: turn-weighted PAUC@omega=0.5 chart from the Interaction Models blog post.
import type { Leaderboard } from './types.ts';
import { tmInteractionBarRows, TM_INTERACT_URL, TM_TERMS } from '../lib/boards/lb-ps-tm.ts';

const board: Leaderboard = {
  benchmark: 'proactive-videoqa',
  static: 'paper',
  url: TM_INTERACT_URL,
  feed: `${TM_INTERACT_URL} (ProactiveVideoQA bar chart)`,
  terms: TM_TERMS,
  fetch: () => tmInteractionBarRows('ProactiveVideoQA'),
};

export default board;
