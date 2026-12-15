// The superscript 2 is a footnote. The published means are signed Spearman correlations.
import type { Leaderboard } from './types.ts';
import { distinct, readmeRows, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://raw.githubusercontent.com/MSBMI-SAFE/AbBiBench/HEAD/README.md';
const labels = [
  '1mhp', '1mlc', '1n8z', '2fjg', '3gbn_h1', '3gbn_h9', '4fqi_h1', '4fqi_h3',
  '4d5_her2', '5a12_ang2', '5a12_vegf', 'aayl50', 'aayl49', 'aayl49_ML', 'aayl51', 'aayl52',
];
const board: Leaderboard = {
  benchmark: 'abbibench',
  url: 'https://github.com/MSBMI-SAFE/AbBiBench#leaderboard',
  feed,
  terms: 'The AbBiBench authors publish aggregate correlations in the project README.',
  headline: 'The authors report approximate mean Spearman correlation across 16 assays from rounded values in their October 19, 2026 snapshot.',
  parts: Object.fromEntries(labels.map(name => [name, { name, group: 'Assay' }])),
  stats: { rank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'The authors use Figure 3b to order tied rounded means.' } },
  async fetch() {
    const rows = await readmeRows(feed, [
      'AbBiBench: Antibody Binding Benchmarking', '19 October 2026', '23 evaluated implementations across 16 assays',
      '<!-- manuscript-leaderboard:start -->', '<!-- manuscript-leaderboard:end -->',
      '² Approximate arithmetic mean across the 16 assays',
    ], ['Rank¹', 'Model Type', 'Model / score', ...labels, 'Approx. mean ρ² ↑'], 23);
    if (rows.length !== 23) throw new Error('AbBiBench snapshot changed');
    return distinct(rows.map(([rank, type, model, ...values]) => {
      const metrics: Record<string, number> = { rank: value(rank, 1, 23) };
      labels.forEach((name, i) => { metrics[name] = value(values[i], -1, 1); });
      return { model, setting: type, score: value(values[labels.length], -1, 1), metrics };
    }));
  },
};
export default board;
