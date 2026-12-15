// Gemini Embedding 2, Table 4 (S5.T4), ArtCap [43] R@5, all 12 model variants.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://arxiv.org/html/2605.27295';

export default {
  benchmark: 'artcap',
  url: 'https://arxiv.org/abs/2605.27295',
  feed,
  host: 'Google',
  static: 'paper',
  terms: 'The authors publish these results in the paper at https://arxiv.org/abs/2605.27295.',
  headline: 'Google reports zero-shot image-to-text recall at five on ArtCap as a percentage.',
  async fetch() {
    const table = await sourceTable(feed, '931ab02c08dc1f624cc8');
    return checked(table.slice(2).map(([name, variant, , score]) => ({
      model: name.replace(/\s*\[\s*\d+\s*\]$/, '') + (variant === '-' ? '' : ' ' + variant),
      score: numberIn(score),
      setting: 'Zero-shot image-to-text retrieval',
    })), 12);
  },
} satisfies Leaderboard;
