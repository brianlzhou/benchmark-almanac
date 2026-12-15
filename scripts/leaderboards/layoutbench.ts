// LayoutBench project page, "Evaluation on LayoutBench". The authors give
// AP/AP50 and FID/SceneFID in separate PNG tables. Exclude CLEVR validation,
// the two ground-truth controls and the separate LayoutBench-COCO extension.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const SITE = 'https://layoutbench.github.io/';
const AP = SITE + 'static/images/layout_accuracy_table.png';
const FID = SITE + 'static/images/FID_table.png';
const splits = [
  ['few', 'Few objects', 'Number'], ['many', 'Many objects', 'Number'],
  ['center', 'Center', 'Position'], ['boundary', 'Boundary', 'Position'],
  ['tiny', 'Tiny objects', 'Size'], ['large', 'Large objects', 'Size'],
  ['horizontal', 'Horizontal', 'Shape'], ['vertical', 'Vertical', 'Shape'],
];
function result(model: string, score: number, ap50: number, fid: number, sceneFid: number, cells: number[]): LeaderboardRow {
  const metrics: Record<string, number> = { ap50, fid, sceneFid };
  splits.forEach(([k], i) => {
    metrics[k] = cells[2 * i];
    metrics[k + 'AP50'] = cells[2 * i + 1];
  });
  return { model, score, metrics };
}
const rows = [
  result('LDM', 9.9, 29.0, 31.1, 57.9,
    [14.0, 48.7, 4.7, 20.7, 5.5, 28.0, 5.9, 15.1, 0.0, 0.0, 37.8, 68.2, 2.0, 12.8, 9.3, 38.5]),
  result('ReCo', 7.6, 25.4, 30.4, 58.2,
    [8.5, 36.9, 2.5, 12.7, 2.8, 17.4, 2.5, 8.7, 0.0, 0.0, 32.4, 70.5, 3.0, 19.3, 8.7, 37.8]),
  result('IterInpaint', 36.5, 64.1, 31.4, 49.0,
    [50.4, 80.5, 52.4, 87.7, 49.6, 83.8, 50.1, 82.1, 2.4, 7.9, 63.1, 92.6, 4.7, 18.5, 19.3, 60.1]),
];
async function checked(url: string, digest: string, data: LeaderboardRow[]) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await chartRows(url, digest, data);
    } catch (error) {
      if (attempt >= 3 || !(error instanceof TypeError) || error.message !== 'fetch failed') throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}
export default {
  benchmark: 'layoutbench',
  static: 'paper',
  url: SITE,
  feed: AP,
  terms: 'Cho and colleagues publish the layout accuracy and image quality tables on the LayoutBench project page. The reader checks both image hashes.',
  headline: 'The score is the authors’ average precision across eight LayoutBench splits of 1,000 images each. AP50 uses a 0.5 overlap threshold. The authors report LayoutBench-COCO separately.',
  stats: {
    ap50: { name: 'Average precision at 0.5 overlap', unit: '%', better: 'higher' },
    fid: { name: 'Fréchet inception distance', unit: 'score', better: 'lower' },
    sceneFid: { name: 'SceneFID', unit: 'score', better: 'lower' },
  },
  parts: Object.fromEntries(splits.flatMap(([k, name, group]) => [
    [k, { name, group, unit: '%', better: 'higher' }],
    [k + 'AP50', { name, group: group + ' at AP50', unit: '%', better: 'higher' }],
  ])),
  async fetch() {
    await checked(FID, '118ba5662ee67b76f97bbf2488bcf6f0fa4cdc87fe2f1d3155b349486f0aea2c', []);
    return checked(AP, '300533a48268729db4b96b5c8ddfc545ab6b513f288d03ac826f9882d0010b93', rows);
  },
} satisfies Leaderboard;
