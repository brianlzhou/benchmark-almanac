// Based, Table 1 (S6.T1), Info. Extraction, SWDE Acc. and Params/Tokens.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://arxiv.org/html/2402.18668';

export default {
  benchmark: 'swde',
  url: 'https://arxiv.org/abs/2402.18668',
  feed,
  host: 'Based authors',
  static: 'paper',
  terms: 'The authors publish these results in the paper at https://arxiv.org/abs/2402.18668.',
  headline: 'The Based authors report zero-shot extraction accuracy on their SWDE adaptation. The training runs differ in architecture, size and token budget.',
  stats: { training: { name: 'Training tokens', unit: 'billions' } },
  async fetch() {
    const t = await sourceTable(feed, 'c49cab8edc35fdf0fa6b');
    return checked(t.slice(3).flatMap(r => {
      if (r[7] === '—') return [];
      const [size, budget] = r[1].split('/');
      const params = numberIn(size.slice(0, -1)) / (size.endsWith('m') ? 1000 : 1);
      return [{
        model: r[0] + ' ' + size.toUpperCase(),
        setting: 'Trained on ' + budget.toUpperCase() + ' Pile tokens, zero-shot',
        score: numberIn(r[7]),
        params,
        metrics: { training: numberIn(budget.slice(0, -1)) },
      }];
    }), 13);
  },
} satisfies Leaderboard;
