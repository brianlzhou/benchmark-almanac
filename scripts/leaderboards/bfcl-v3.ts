// Berkeley Function Calling Leaderboard V3 evaluates single-turn, live, and multi-turn stateful function calls.
// Reads the final frozen V3 snapshot (2025-06-14) from HuanzhiMao/BFCL-Result before V4 columns were added.
import type { Leaderboard } from './types.ts';
import v3 from './berkeley-function-calling-leaderboard-bfcl.ts';

const board: Leaderboard = {
  ...v3,
  benchmark: 'bfcl-v3',
};

export default board;
