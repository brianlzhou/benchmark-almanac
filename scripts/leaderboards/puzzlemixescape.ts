// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// PuzzleMixEscape evaluates autonomous 3D room exploration and multi-step puzzle solving across 94 levels in four difficulty groups.
// Table 2 reports Escape Rate (ER, %), Completion Score (CC, %), Item Solve Rate (ISR, %), Average Steps (AS), Token Consumption (TC, thousands) and Hint Trigger Rate (HTR, %) for 6 frontier models (skipping Human).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.00725';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'puzzlemixescape',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.00725',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2612.00725 with robots.txt allowing HTML access.',
  headline: 'Table 2 reports Escape Rate (%) separately for Easy, Medium-A, Medium-B and Hard rooms without an overall column, so this is the plain mean of the four difficulty groups.',
  parts: {
    easy: { name: 'Easy Escape Rate', unit: '%', better: 'higher' },
    mediumA: { name: 'Medium-A Escape Rate', unit: '%', better: 'higher' },
    mediumB: { name: 'Medium-B Escape Rate', unit: '%', better: 'higher' },
    hard: { name: 'Hard Escape Rate', unit: '%', better: 'higher' },
  },
  stats: {
    ccMean: { name: 'Mean Completion Score', unit: '%', better: 'higher' },
    isrMean: { name: 'Mean Item Solve Rate', unit: '%', better: 'higher' },
    asMean: { name: 'Mean Average Steps', unit: 'count', better: 'lower' },
    htrMean: { name: 'Mean Hint Trigger Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Easy' && g[0]?.[19] === 'Hard' && g[1]?.[0] === 'Models');
    if (!t) throw new Error('PuzzleMixEscape Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const easy = num(r[1]);
      const mediumA = num(r[7]);
      const mediumB = num(r[13]);
      const hard = num(r[19]);
      if (easy === undefined || mediumA === undefined || mediumB === undefined || hard === undefined) continue;
      const metrics: Record<string, number> = { easy, mediumA, mediumB, hard };
      const avg4 = (offset: number) => {
        const vals = [num(r[offset]), num(r[offset + 6]), num(r[offset + 12]), num(r[offset + 18])];
        if (vals.every((v): v is number => v !== undefined)) {
          return r2((vals[0] + vals[1] + vals[2] + vals[3]) / 4);
        }
        return undefined;
      };
      const ccMean = avg4(2);
      const isrMean = avg4(3);
      const asMean = avg4(4);
      const htrMean = avg4(6);
      if (ccMean !== undefined) metrics.ccMean = ccMean;
      if (isrMean !== undefined) metrics.isrMean = isrMean;
      if (asMean !== undefined) metrics.asMean = asMean;
      if (htrMean !== undefined) metrics.htrMean = htrMean;
      rows.push({ model, score: r2((easy + mediumA + mediumB + hard) / 4), metrics });
    }
    return checked(rows, 6);
  },
};

export default board;
