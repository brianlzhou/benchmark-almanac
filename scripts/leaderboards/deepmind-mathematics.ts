// The source reports no overall score. The headline is the plain mean of Interpolation and Extrapolation accuracy (%), computed by this importer.
// Reads Table 1 from the DeepMind Mathematics Dataset arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1904.01557';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'deepmind-mathematics',
  url: 'https://arxiv.org/abs/1904.01557',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 1 reports Interpolation and Extrapolation accuracies separately, so this is the plain mean of both (converted to percent).',
  parts: {
    interpolation: 'Interpolation',
    extrapolation: 'Extrapolation',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.includes('Interpolation') && t[0]?.includes('Extrapolation'));
    if (!table) throw new Error('DeepMind Mathematics Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const interp = num(r[2]);
      const extrap = num(r[3]);
      if (!model || interp === undefined || extrap === undefined) continue;
      const pMatch = (r[1] ?? '').match(/^(\d+(?:\.\d+)?)M$/i);
      const params = pMatch ? Number(pMatch[1]) / 1000 : undefined;
      rows.push({
        model,
        ...(params ? { params } : {}),
        score: r2(((interp + extrap) / 2) * 100),
        metrics: {
          interpolation: r2(interp * 100),
          extrapolation: r2(extrap * 100),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
