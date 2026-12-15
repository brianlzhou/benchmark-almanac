// Text2CAD evaluates parametric CAD sequence generation from text prompts using Chamfer Distance (CD, lower is better), Invalidity Ratio (IR, lower is better) and command F1 scores.
// Table 1 reports Expert Level (L3) Median CD (headline, lower is better), Mean CD, Invalidity Ratio and Line/Arc/Circle/Extrusion F1 for DeepCAD, Text2CAD w/o Adaptive Layer and Text2CAD.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.17106';

const board: Leaderboard = {
  benchmark: 'text2cad',
  static: 'paper',
  url: 'https://arxiv.org/abs/2409.17106',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2409.17106 with robots.txt allowing HTML access.',
  headline: 'Table 1 reports quantitative geometry metrics on Expert Level (L3) prompts, using Median Chamfer Distance (lower is better) as the headline alongside Mean CD, Invalidity Ratio and command F1 stats.',
  stats: {
    meanCd: { name: 'Mean Chamfer Distance', unit: 'score', better: 'lower' },
    invalidityRatio: { name: 'Invalidity Ratio (IR)', unit: '%', better: 'lower' },
    f1Line: { name: 'Line F1', unit: '%', better: 'higher' },
    f1Arc: { name: 'Arc F1', unit: '%', better: 'higher' },
    f1Circle: { name: 'Circle F1', unit: '%', better: 'higher' },
    f1Extrusion: { name: 'Extrusion F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Line' && g[1]?.[5]?.startsWith('Median CD'));
    if (!t) throw new Error('Text2CAD Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[5]);
      if (!raw || score === undefined) continue;
      let model = raw;
      let setting = 'Expert Level (L3)';
      if (/w\/o AL$/i.test(raw)) {
        model = raw.replace(/\s*w\/o AL$/i, '').trim();
        setting = 'Expert Level (L3), w/o Adaptive Layer';
      }
      const metrics: Record<string, number> = {};
      const map: [string, number][] = [
        ['f1Line', 1], ['f1Arc', 2], ['f1Circle', 3], ['f1Extrusion', 4],
        ['meanCd', 6], ['invalidityRatio', 7],
      ];
      for (const [k, i] of map) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, setting, score, metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
