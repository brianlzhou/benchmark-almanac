// LRW-1000 evaluates word-level Mandarin lip reading across 1,000 classes from 718,018 clips of over 2,000 speakers.
// Table IV on page 7 of the PDF reports Top-1 accuracy (%), Top-5 accuracy (%), Top-10 accuracy (%) and Top-1 Kappa for 3 models (LSTM-5, D3D and 3D+2D).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/1810.06990';

const board: Leaderboard = {
  benchmark: 'lrw-1000',
  static: 'paper',
  url: 'https://arxiv.org/abs/1810.06990',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1810.06990 with robots.txt allowing PDF access.',
  stats: {
    top5: { name: 'Top-5 accuracy', unit: '%', better: 'higher' },
    top10: { name: 'Top-10 accuracy', unit: '%', better: 'higher' },
    kappa: { name: 'Top-1 Cohen kappa', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('TABLE IV') && /LRW-1000/.test(p) && /Kappa\s*\(Top-1\)/.test(p));
    if (!page) throw new Error('LRW-1000 Table IV not found');

    const start = page.indexOf('TABLE IV');
    const slice = page.slice(start, start + 600);
    const rows: LeaderboardRow[] = [];
    const re = /^\s*(LSTM-5|D3D|3D\+2D)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\b/gm;
    for (const m of slice.matchAll(re)) {
      const score = num(m[2]);
      const top5 = num(m[3]);
      const top10 = num(m[4]);
      const kappa = num(m[5]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (top5 !== undefined) metrics.top5 = top5;
      if (top10 !== undefined) metrics.top10 = top10;
      if (kappa !== undefined) metrics.kappa = kappa;
      rows.push({ model: m[1], score, metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
