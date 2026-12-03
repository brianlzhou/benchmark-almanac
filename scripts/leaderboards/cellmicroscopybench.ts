// CellMicroscopyBench on benchmarks.bio (LatchBio), read from the site's V1 results JSON through bioRows in
// biosecbench-refusal.ts (list "cellmicroscopybench"). The score is the benchmark's macro-mean pass rate (0 to 100).
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'cellmicroscopybench',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/cellmicroscopy',
  feed: bioFeed('cellmicroscopybench'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('cellmicroscopybench'),
};
export default board;
