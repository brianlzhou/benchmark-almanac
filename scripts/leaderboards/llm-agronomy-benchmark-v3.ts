import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { agronomyAliases, agronomyRows, agronomyStats } from '../lib/boards/agronomy.ts';

const feed = 'https://raw.githubusercontent.com/gbstox/agronomy_llm_benchmarking/main/README.md';
const board: Leaderboard = {
  benchmark: 'llm-agronomy-benchmark-v3',
  url: 'https://github.com/gbstox/agronomy_llm_benchmarking#leaderboard',
  feed,
  aliases: agronomyAliases,
  terms: 'Public leaderboard in the authors’ GitHub repository. The repository lists no license. The raw file host has no robots.txt.',
  headline: 'The authors weight core text at 10%, label facts at 20%, extension numbers at 25%, image identification at 15% and field photos at 30%.',
  stats: {
    ...agronomyStats,
    imageInput: { name: 'Image input', unit: 'score', note: 'A value of 1 means the model accepts images. A value of 0 means it accepts only text.' },
  },
  async fetch() {
    return agronomyRows(await fetchText(feed), 'v3');
  },
};
export default board;
