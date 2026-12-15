// Sabiá, Table 3, Native, FaQuAD (F1), 15 named models. Table 1 records 63 test cases and four examples.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://arxiv.org/html/2304.07880';

export default {
  benchmark: 'faquad',
  url: 'https://arxiv.org/abs/2304.07880',
  feed,
  host: 'Sabiá authors',
  static: 'paper',
  terms: 'The authors publish these results in the paper at https://arxiv.org/abs/2304.07880.',
  headline: 'The Sabiá authors report four-shot F1 on all 63 FaQuAD evaluation questions.',
  async fetch() {
    const t = await sourceTable(feed, 'cd19b3d2840964fd8676');
    return checked(t.slice(3).map(r => ({
      model: r[0], score: numberIn(r[7]), setting: '4-shot',
    })), 15);
  },
} satisfies Leaderboard;
