// ThreeDWorld Transport Challenge evaluates embodied agents transporting 6 to 8 household objects to a goal area across 5 unseen 3D houses.
// Table 1 on page 8 of the PDF reports average Transport Rate (0 to 1, scaled by 100 to %) and standard deviation across 5 unseen rooms for 5 baseline agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2103.14025';
const r1 = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'threedworld-transport-challenge',
  static: 'paper',
  url: 'https://arxiv.org/abs/2103.14025',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2103.14025 with robots.txt allowing PDF access.',
  stats: {
    std: { name: 'Transport Rate SD', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 1:') && /Transport Rate/.test(p) && /Semantic Exploration/.test(p));
    if (!page) throw new Error('ThreeDWorld Transport Challenge Table 1 not found');

    const start = page.indexOf('Table 1:');
    const slice = page.slice(start, start + 1800);
    const rows: LeaderboardRow[] = [];
    const re = /^\s*(Pure RL|RL Exploration|Frontier Exploration|Active Exploration|Semantic Exploration)\s+(\d+\.\d+)\s*[±]\s*(\d+\.\d+)/gm;
    for (const m of slice.matchAll(re)) {
      const rate = num(m[2]);
      const sd = num(m[3]);
      if (rate === undefined) continue;
      rows.push({
        model: m[1],
        score: r1(rate),
        ...(sd !== undefined ? { metrics: { std: r1(sd) } } : {}),
      });
    }
    return checked(rows, 5);
  },
};

export default board;
