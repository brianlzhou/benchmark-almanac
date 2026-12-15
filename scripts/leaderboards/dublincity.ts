// DublinCity evaluates semantic classification of airborne urban LiDAR point clouds across five object classes.
// Table 1 on page 7 reports Overall and Average Class accuracy (%) for PointNet, PointNet++ and So-Nets across four point counts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/1909.03613';

const board: Leaderboard = {
  benchmark: 'dublincity',
  static: 'paper',
  url: 'https://arxiv.org/abs/1909.03613',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1909.03613 with robots.txt allowing PDF access.',
  stats: {
    avgClassAcc: { name: 'Average class accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 1: Overall and Avg. class classification scores'));
    if (!page) throw new Error('DublinCity Table 1 not found');

    const rows: LeaderboardRow[] = [];
    const models = ['PointNet', 'PointNet++', 'So-Nets'];
    for (const line of page.split(/\r?\n/)) {
      const m = line.match(/^\s*(512|1024|2048|4096)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const pts = m[1];
      const vals = m.slice(2).map(Number);
      for (let i = 0; i < models.length; i++) {
        rows.push({
          model: models[i],
          setting: `${pts} points`,
          score: vals[i * 2 + 1],
          metrics: { avgClassAcc: vals[i * 2] },
        });
      }
    }
    return checked(rows, 12);
  },
};

export default board;
