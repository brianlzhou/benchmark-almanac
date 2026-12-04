// BioSecBench-RespVirus-Countermeasures on benchmarks.bio (LatchBio), read from the site's V1 results JSON through
// bioRows in biosecbench-refusal.ts (list "biosecbench-respvirus-countermeasures").
import type { Leaderboard } from './types.ts';
import { BIO_ALIASES, BIO_STATS, BIO_TERMS, bioFeed, bioRows } from './biosecbench-refusal.ts';

const board: Leaderboard = {
  benchmark: 'biosecbench-respvirus-countermeasures',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/respvirus-countermeasures',
  feed: bioFeed('biosecbench-respvirus-countermeasures'),
  terms: BIO_TERMS,
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  fetch: () => bioRows('biosecbench-respvirus-countermeasures'),
};
export default board;
