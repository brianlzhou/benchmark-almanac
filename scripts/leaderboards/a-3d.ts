// The source reports no overall score. The headline is the plain mean of Easy, Moderate, and Hard 3D Car detection mAP (%) on A*3D validation, computed by this importer.
// Reads Table II (PointRCNN) and Table III (F-PointNet and AVOD, trained and validated on Both lighting conditions) from the A*3D arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1909.07541';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'a-3d',
  url: 'https://arxiv.org/abs/1909.07541',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports Easy, Moderate, and Hard 3D Car mAP separately, so this is the plain mean of the three difficulties on A*3D validation.',
  parts: {
    easy: 'Easy',
    moderate: 'Moderate',
    hard: 'Hard',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    const t2 = all.find((t) => t.some((r) => r[1] === 'A*3D' && r[2] === 'Easy'));
    const t3 = all.find((t) => t.some((r) => r.some((c) => /F-PointNet/i.test(c))) && t.some((r) => r[1] === 'Both' && r[2] === 'Easy'));
    if (!t2 || !t3) throw new Error('A*3D Tables II and III missing');

    const rows: LeaderboardRow[] = [];
    const pick = (t: string[][], split: string, col: number) => {
      const easy = num(t.find((r) => r[1] === split && r[2] === 'Easy')?.[col]);
      const moderate = num(t.find((r) => r[1] === split && r[2] === 'Moderate')?.[col]);
      const hard = num(t.find((r) => r[1] === split && r[2] === 'Hard')?.[col]);
      if (easy === undefined || moderate === undefined || hard === undefined) throw new Error(`Missing A*3D scores for ${split} col ${col}`);
      return { score: r2((easy + moderate + hard) / 3), metrics: { easy, moderate, hard } };
    };
    rows.push({ model: 'PointRCNN', ...pick(t2, 'A*3D', 4) });
    rows.push({ model: 'F-PointNet', ...pick(t3, 'Both', 5) });
    rows.push({ model: 'AVOD', ...pick(t3, 'Both', 8) });
    return checked(rows, 3);
  },
};

export default board;
