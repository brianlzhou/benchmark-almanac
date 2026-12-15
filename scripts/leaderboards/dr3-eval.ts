import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r1-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://nju-link.github.io/DR3-Eval/';
const scales = ['64k', '128k', '512k'];
const dimensions = [
  ['irUF', 'Information recall from user files'],
  ['irSC', 'Information recall from the sandbox corpus'],
  ['cc', 'Citation coverage'],
  ['fa', 'Factual accuracy'],
  ['if', 'Instruction following'],
  ['dq', 'Depth quality'],
];
const dimensionsByScale: Record<string, BoardStat> = Object.fromEntries(
  dimensions.flatMap(([key, name]) => scales.map((scale) => [
    key + scale, { name: name + ' · ' + scale, unit: '%', better: 'higher' },
  ])),
);

export default {
  benchmark: 'dr3-eval',
  url: feed + '#leaderboard',
  feed,
  terms: 'The DR³-Eval authors publish the leaderboard and invite submissions on the project page (arXiv:2604.14683).',
  headline: 'Published average across six measures with a 128k-token sandbox corpus. The leaderboard also reports results at 64k and 512k.',
  stats: {
    avg64k: { name: 'Overall average · 64k corpus', unit: '%', better: 'higher' },
    avg512k: { name: 'Overall average · 512k corpus', unit: '%', better: 'higher' },
    ...dimensionsByScale,
  },
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [
        [['Model', 1, 2], ['IR UF', 3], ['IR SC', 3], ['CC', 3], ['FA', 3], ['IF', 3], ['DQ', 3], ['Avg.', 3]],
        Array(7).fill(scales).flat(),
      ],
      width: 22, min: 8,
    });
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[0]), score: decimal(r[20]),
      metrics: {
        avg64k: decimal(r[19]), avg512k: decimal(r[21]),
        ...byColumn(r, Object.keys(dimensionsByScale), 1),
      },
    }));
  },
} satisfies Leaderboard;
