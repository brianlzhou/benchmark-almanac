import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { agronomyAliases, agronomyRows, agronomyStats, fbnColumns } from '../lib/boards/agronomy.ts';

// The December 2026 revision replaced the text ranking with a weighted multimodal score.
const revision = 'a1f65e4739382b3794ba5c934720eefddbd88ea9';
const feed = 'https://raw.githubusercontent.com/gbstox/agronomy_llm_benchmarking/' + revision + '/README.md';
const board: Leaderboard = {
  benchmark: 'llm-agronomy-benchmark-fbn',
  url: 'https://github.com/gbstox/agronomy_llm_benchmarking/blob/' + revision + '/README.md#leaderboard',
  feed,
  aliases: agronomyAliases,
  terms: 'Public leaderboard in the authors’ GitHub repository. The repository lists no license. The raw file host has no robots.txt.',
  headline: 'Accuracy on 425 text questions. The three image scores do not affect the ranking.',
  parts: Object.fromEntries(fbnColumns.filter(k => !k.startsWith('Image ')).map(k => [k, k])),
  stats: {
    ...agronomyStats,
    'Image Disease': { name: 'Image disease accuracy', unit: '%', better: 'higher' },
    'Image Pest': { name: 'Image pest accuracy', unit: '%', better: 'higher' },
    'Image Weed': { name: 'Image weed accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return agronomyRows(await fetchText(feed), 'fbn');
  },
};
export default board;
