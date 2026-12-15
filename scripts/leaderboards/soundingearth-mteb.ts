// The two evaluations cover the same 2,048 locations, with 1,000 queries in each direction.
// The published MTEB contribution reports one model and a separate random control.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface Contribution {
  id: number;
  html_url: string;
  user: { login: string };
  pull_request: { merged_at: string };
  body: string;
}
const board: Leaderboard = {
  benchmark: 'soundingearth-mteb',
  url: 'https://github.com/embeddings-benchmark/mteb/pull/4966',
  feed: 'https://api.github.com/repos/embeddings-benchmark/mteb/issues/4966',
  terms: 'The MTEB maintainers publish the two aggregate results in the merged SoundingEarth contribution.',
  static: 'paper',
  headline:
    'The Almanac averages nDCG@10 in both directions. Each direction has 1,000 queries. The random encoder supplies a separate reference.',
  parts: {
    a2i: { name: 'Audio to image', group: 'Direction', unit: 'score', better: 'higher' },
    i2a: { name: 'Image to audio', group: 'Direction', unit: 'score', better: 'higher' },
  },
  stats: {
    randomA2i: { name: 'Random reference · audio to image', unit: 'score' },
    randomI2a: { name: 'Random reference · image to audio', unit: 'score' },
  },
  async fetch() {
    const issue = await fetchJson<Contribution>(board.feed);
    if (
      issue.id !== 4923162815 ||
      issue.html_url !== board.url ||
      issue.user?.login !== 'dukesun99' ||
      issue.pull_request?.merged_at !== '2026-07-20T06:51:15Z' ||
      typeof issue.body !== 'string'
    )
      throw new Error('Check the MTEB SoundingEarth contribution');
    const body = issue.body.replace(/\r\n/g, '\n');
    if (
      createHash('sha256').update(body).digest('hex') !==
      '0ca9d761d12d1d24bc671532937a2e02d5db73b1471dd22da36848cd472da2a9'
    )
      throw new Error('Check updated SoundingEarth measurements');
    const a2i = 0.0294,
      i2a = 0.0233;
    return [
      {
        model: 'LCO-Embedding-Omni-3B',
        score: (a2i + i2a) / 2,
        metrics: { a2i, i2a, randomA2i: 0.0025, randomI2a: 0.0027 },
      },
    ];
  },
};
export default board;
