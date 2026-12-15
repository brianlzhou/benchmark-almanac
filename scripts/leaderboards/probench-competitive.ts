// ProBench competitive programming, not the similarly named multimodal task.
import type { Leaderboard } from './types.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
import { distinct, readmeRows, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://raw.githubusercontent.com/YL-9/probench/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'probench-competitive',
  url: 'https://github.com/YL-9/probench#leaderboard',
  feed,
  terms: 'The ProBench authors publish aggregate results in their public GitHub README.',
  headline: 'Pass@1 across the competitive programming benchmark, in percent.',
  aliases: { 'Mistral-Large-Instruct-2411': 'mistral-large-2-nov-2024' },
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    firstSize: { name: 'First reported size', unit: 'billions', note: 'The number before the slash in the authors’ two-part size field.' },
  },
  async fetch() {
    const rows = await readmeRows(feed,
      ['2502.20868', 'ProBench: Benchmarking Large Language Models in Competitive Programming', '## Leaderboard'],
      ['Rank', 'Model', 'Size', 'Reasoning', 'Pass@1'], 9);
    if (!rows.some(r => value(r[4]) > 1)) throw new Error('ProBench percentage scale changed');
    return distinct(rows.map(([rank, name, size, reason, pass]) => {
      const match = /^(?:(\d+(?:\.\d+)?)\/)?(\d+(?:\.\d+)?)B$/.exec(size);
      if (!match || !(Number(match[2]) > 0) || !/^[01]$/.test(reason)) throw new Error('ProBench size or reasoning flag changed');
      const params = Number(match[2]);
      const metrics: Record<string, number> = { rank: value(rank, 1, rows.length) };
      if (match[1]) metrics.firstSize = value(match[1], 0, params);
      return {
        model: guardAmbiguousModel(name), score: value(pass), params, metrics,
        setting: reason === '1' ? 'Reasoning' : 'No reasoning',
      };
    }));
  },
};
export default board;
