// LatchBio IVMicroscopyBench: percentage of graded intravital microscopy conclusions that are correct.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { BIO_ALIASES, BIO_STATS, bioUsage, type BioResult } from './biosecbench-refusal.ts';

const feed = 'https://benchmarks.bio/benchmarks/ivmicroscopybench/latest.json';

const board: Leaderboard = {
  benchmark: 'ivmicroscopybench',
  harnesses: 'system',
  reference: ['Pi'],
  url: 'https://benchmarks.bio/ivmicroscopy',
  feed,
  terms: 'The publisher supplies a citation and download on the board at https://benchmarks.bio/ivmicroscopy. The site permits crawling in robots.txt.',
  aliases: BIO_ALIASES,
  stats: BIO_STATS,
  async fetch() {
    const { results } = await fetchJson<{ results: BioResult[] }>(feed);
    if (results.length < 20) throw new Error(`Missing ranked IVMicroscopyBench configurations: ${results.length}`);
    return results.map((r) => {
      if (!r.model || !r.harness || !Number.isFinite(r.scorePct)) throw new Error('Missing ranked result');
      return {
        model: r.model.replace(/\*$/, ''),
        harness: r.harness,
        setting: r.modelVariant ?? undefined,
        score: r.scorePct,
        ...bioUsage(r),
      };
    });
  },
};

export default board;
