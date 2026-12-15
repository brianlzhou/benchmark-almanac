// Thinking Machines TimeSpeak: time-awareness macro-accuracy chart from the Interaction Models blog post.
import type { Leaderboard } from './types.ts';
import { tmInteractionBarRows, TM_INTERACT_URL, TM_TERMS } from '../lib/boards/lb-ps-tm.ts';

const board: Leaderboard = {
  benchmark: 'timespeak',
  static: 'paper',
  url: TM_INTERACT_URL,
  feed: `${TM_INTERACT_URL} (TimeSpeak bar chart)`,
  terms: TM_TERMS,
  fetch: () => tmInteractionBarRows('TimeSpeak'),
};

export default board;
