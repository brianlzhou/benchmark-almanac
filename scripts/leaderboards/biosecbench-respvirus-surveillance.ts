// BioSecBench-RespVirus-Surveillance on benchmarks.bio (LatchBio), read from the site's V1 results JSON through
// bioRows in biosecbench-refusal.ts (list "biosecbench-respvirus-surveillance").
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'biosecbench-respvirus-surveillance',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/respvirus-surveillance',
  feed: bioFeed('biosecbench-respvirus-surveillance'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('biosecbench-respvirus-surveillance'),
};
export default board;
