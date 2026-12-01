// BioSecBench-Surveillance on benchmarks.bio (LatchBio), read from the site's V1 results JSON through bioRows in
// biosecbench-refusal.ts (list "biosecbench-surveillance"). The score is the benchmark's macro-mean pass rate (0 to 100).
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_PAGE, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'biosecbench-surveillance',
  harnesses: 'system',
  reference: ['Pi'],
  url: BIO_PAGE,
  feed: bioFeed('biosecbench-surveillance'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('biosecbench-surveillance'),
};
export default board;
