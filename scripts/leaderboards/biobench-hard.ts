// BioBench-Hard on benchmarks.bio (LatchBio), read from the site's V1 results JSON through bioRows in
// biosecbench-refusal.ts (list "biobenchhard"). The score is the pass rate (0 to 100) over 80 hard biology
// analysis tasks, each run eight times per model and harness.
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'biobench-hard',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/biobenchhard',
  feed: bioFeed('biobenchhard'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('biobenchhard'),
};
export default board;
