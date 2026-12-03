// BioSecBench-Structure on benchmarks.bio (LatchBio), read from the site's V1 results JSON through bioRows in
// biosecbench-refusal.ts (list "biosecbench-structure"). The score is the benchmark's macro-mean pass rate (0 to 100).
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'biosecbench-structure',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/biosec-structure',
  feed: bioFeed('biosecbench-structure'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('biosecbench-structure'),
};
export default board;
