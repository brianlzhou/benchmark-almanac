// Kuzushiji-MNIST tests 10-class cursive Japanese character recognition scored by top-one accuracy.
// Reads the Benchmarks markdown table from the official rois-codh/kmnist repository README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/rois-codh/kmnist/master/README.md';

const board: Leaderboard = {
  benchmark: 'kuzushiji-mnist',
  url: 'https://github.com/rois-codh/kmnist#benchmarks',
  feed: FEED,
  terms: 'The Kuzushiji-MNIST repository uses CC BY-SA 4.0 at https://github.com/rois-codh/kmnist/blob/master/LICENSE.txt.',
  async fetch() {
    const tables = markdownTables(await fetchText(FEED));
    const table = tables.find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => c === 'Kuzushiji-MNIST'));
    if (!table) throw new Error('Kuzushiji-MNIST benchmark table missing');
    const col = table[0].indexOf('Kuzushiji-MNIST');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[col]);
      if (!model || score === undefined) continue;
      const submitter = r[4]?.trim() || undefined;
      rows.push({ model, score, submitter });
    }
    return checked(rows, 8);
  },
};

export default board;
