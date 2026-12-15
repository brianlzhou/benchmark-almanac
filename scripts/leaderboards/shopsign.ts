// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// ShopSign evaluates Chinese street-view scene text detection on 25,770 images (5,032 test images in horizontal and multi-oriented pairs).
// Table 3 on page 8 of the PDF reports Recall (R), Precision (P) and F-measure (H, 0 to 1) on Horizontal and Multi-Oriented test pairs for 3 detectors across 5 training datasets (14 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/1903.10412';
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const board: Leaderboard = {
  benchmark: 'shopsign',
  static: 'paper',
  url: 'https://arxiv.org/abs/1903.10412',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1903.10412 with robots.txt allowing PDF access.',
  headline: 'Table 3 reports F-measure (H) separately for Horizontal and Multi-Oriented test images without an overall column, so this is the plain mean of the two F-measures.',
  parts: {
    horizontalH: { name: 'Horizontal F-measure', unit: 'score', better: 'higher' },
    multiOrientedH: { name: 'Multi-Oriented F-measure', unit: 'score', better: 'higher' },
  },
  stats: {
    horizontalR: { name: 'Horizontal Recall', unit: 'score', better: 'higher' },
    horizontalP: { name: 'Horizontal Precision', unit: 'score', better: 'higher' },
    multiOrientedR: { name: 'Multi-Oriented Recall', unit: 'score', better: 'higher' },
    multiOrientedP: { name: 'Multi-Oriented Precision', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 3:') && /Multi Oriented/.test(p) && /TextBoxes\+\+/.test(p));
    if (!page) throw new Error('ShopSign Table 3 not found');

    const end = page.indexOf('Table 3:');
    const slice = page.slice(0, end);
    const lines = slice.split('\n');
    const datasets = ['SynthText', 'ShopSign', 'CTW', 'RCTW', 'MTWI'];
    const rawRows: { model: string; vals: number[]; lineIdx: number }[] = [];
    const dsLines: { ds: string; lineIdx: number }[] = [];

    lines.forEach((line, idx) => {
      for (const ds of datasets) {
        if (new RegExp(`\\b${ds}\\b`).test(line)) {
          dsLines.push({ ds, lineIdx: idx });
        }
      }
      const m = line.match(/\b(EAST|TextBoxes\+\+|CTPN)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (m) {
        const vals = m.slice(2).map((x) => num(x)!);
        rawRows.push({ model: m[1], vals, lineIdx: idx });
      }
    });

    const rows: LeaderboardRow[] = [];
    for (const rr of rawRows) {
      let bestDs = '';
      let bestDist = Infinity;
      for (const d of dsLines) {
        const dist = Math.abs(d.lineIdx - rr.lineIdx);
        if (dist < bestDist) { bestDist = dist; bestDs = d.ds; }
      }
      const [horizontalR, horizontalP, horizontalH, multiOrientedR, multiOrientedP, multiOrientedH] = rr.vals;
      rows.push({
        model: rr.model,
        setting: `Trained on ${bestDs}`,
        score: r4((horizontalH + multiOrientedH) / 2),
        metrics: { horizontalH, multiOrientedH, horizontalR, horizontalP, multiOrientedR, multiOrientedP },
      });
    }
    return checked(rows, 14);
  },
};

export default board;
