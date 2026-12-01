// TxBench-Oligo-Discovery on benchmarks.bio (LatchBio), read from the site's V1 results JSON through bioRows in
// biosecbench-refusal.ts (list "txbench-od"). The score is the benchmark's macro-mean pass rate (0 to 100).
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_PAGE, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'txbench-oligo-discovery',
  harnesses: 'system',
  reference: ['Pi'],
  url: BIO_PAGE,
  feed: bioFeed('txbench-od'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('txbench-od'),
};
export default board;
