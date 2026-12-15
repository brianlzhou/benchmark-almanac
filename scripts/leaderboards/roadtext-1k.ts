// The source reports no overall score across tasks. The headline uses Table II frame-level text detection F-score (scaled to percent).
// RoadText-1K evaluates scene text detection, recognition and tracking in 1,000 unconstrained driving video clips.
// Table II on page 6 of the PDF reports Precision, Recall and F-score (0 to 1, scaled by 100 to %) for 3 text detection models (CTPN, EAST and FOTS).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2005.09496';
const r1 = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'roadtext-1k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2005.09496',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2005.09496 with robots.txt allowing PDF access.',
  headline: 'The paper evaluates detection, recognition and tracking in separate tables, so this headline uses Table II frame-level text detection F-score scaled to percent.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('TABLE II:') && /F-score/.test(p) && /CTPN/.test(p));
    if (!page) throw new Error('RoadText-1K Table II not found');

    const start = page.indexOf('TABLE II:');
    const slice = page.slice(start, start + 900);
    const rows: LeaderboardRow[] = [];
    const re = /^\s*(CTPN|EAST|FOTS)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/gm;
    for (const m of slice.matchAll(re)) {
      const p = num(m[2]);
      const rec = num(m[3]);
      const f = num(m[4]);
      if (p === undefined || rec === undefined || f === undefined) continue;
      rows.push({
        model: m[1],
        setting: 'Frame-level text detection',
        score: r1(f),
        metrics: { precision: r1(p), recall: r1(rec) },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
