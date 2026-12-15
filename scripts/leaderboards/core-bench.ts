// CORE-Bench Hard on the Holistic Agent Leaderboard (HAL, Princeton). The page is server-rendered with one
// table: Rank | Scaffold | Primary Model | Verified | Accuracy | Cost (USD) | Runs | Traces. Accuracy (0 to
// 100, sometimes followed by a note on manual validation) is the score and the scaffold the harness. The
// cost column is the total for the run, but the page warns (2026-10-05) that some rows, not all, count each
// API response twice, so it is not kept until HAL re-derives it. Model names may end in a release
// note ("Claude Sonnet 4.5 (September 2025)"), which is dropped.
import type { Leaderboard } from './types.ts';
import { HAL_ALIASES, HAL_TERMS, halRows, halUrl } from '../lib/boards/hal.ts';

const URL = halUrl('corebench_hard');

// the table and its columns are read in scripts/lib/boards/hal.ts, shared with HAL's runs on other boards
const board: Leaderboard = {
  harnesses: 'system', reference: ['CORE-Agent'],
  benchmark: 'core-bench',
  url: URL,
  feed: `${URL} (leaderboard table)`,
  terms: HAL_TERMS,
  verified: 'reproduced by the HAL team',
  aliases: HAL_ALIASES,
  fetch: () => halRows('corebench_hard'),
};
export default board;
