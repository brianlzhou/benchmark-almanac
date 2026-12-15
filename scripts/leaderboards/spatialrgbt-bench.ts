import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://www.anjiecheng.me/SpatialRGPT';
const parts = {
  vertical: 'Below or above', horizontal: 'Left or right', size: 'Big or small',
  height: 'Tall or short', width: 'Wide or thin', depth: 'Behind or in front',
};

export default {
  benchmark: 'spatialrgbt-bench',
  static: 'paper',
  url: feed,
  feed,
  terms: 'The SpatialRGPT authors publish these fixed results on their project page (arXiv:2406.01584).',
  headline: 'Published average success rate for qualitative questions about six spatial relations. The authors evaluate quantitative questions separately.',
  parts,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [['Method', 'Below/ Above', 'Left/ Right', 'Big/ Small', 'Tall/ Short', 'Wide/ Thin', 'Behind/ Front', 'Avg.']],
      width: 8, min: 9,
    });
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[0].replace(/\s*\+SoM$/, '')),
      setting: r[0].endsWith('+SoM') ? 'SoM' : undefined,
      score: decimal(r[7]), metrics: byColumn(r, Object.keys(parts), 1),
    }));
  },
} satisfies Leaderboard;
