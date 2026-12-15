// Roboflow 100 (arXiv:2211.13523, Table 3): 100-dataset object detection benchmark across seven
// domain categories, reporting overall mAP@0.50 (%) for YOLOv5 and YOLOv7 (GLIP is omitted because
// Table 3 reports it on the incompatible mAP@0.50:0.95 metric).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2211.13523';
const r1 = (v: number) => Math.round(v * 1000) / 10;

const CAT_KEYS: [string, string][] = [
  ['aerial', 'Aerial'],
  ['videogames', 'Videogames'],
  ['microscopic', 'Microscopic'],
  ['underwater', 'Underwater'],
  ['documents', 'Documents'],
  ['electromagnetic', 'Electromagnetic'],
  ['realWorld', 'Real World'],
];

const LABEL_TO_KEY = new Map(CAT_KEYS.map(([k, l]) => [l.toLowerCase(), k]));

const board: Leaderboard = {
  benchmark: 'roboflow-100',
  static: 'paper',
  url: 'https://arxiv.org/abs/2211.13523',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall average mAP@0.50 (%) across 100 datasets and 7 categories from Table 3 (YOLOv5 and YOLOv7, omitting GLIP which uses mAP@0.50:0.95).',
  parts: Object.fromEntries(CAT_KEYS),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 9 && t[0]?.[0] === 'Category' && t[0]?.[1] === 'YOLOv5' && t[0]?.[2] === 'YOLOv7');
    if (!tbl) throw new Error('Roboflow 100 Table 3 not found');

    const models = [
      { name: 'YOLOv5', col: 1 },
      { name: 'YOLOv7', col: 2 },
    ];
    const parts: Record<string, number>[] = models.map(() => ({}));
    const totals: (number | undefined)[] = models.map(() => undefined);

    for (const r of tbl.slice(1)) {
      const cat = (r[0] ?? '').trim();
      if (/^Total$/i.test(cat)) {
        models.forEach((m, idx) => {
          const v = num(r[m.col]);
          if (v !== undefined) totals[idx] = r1(v);
        });
        continue;
      }
      const key = LABEL_TO_KEY.get(cat.toLowerCase());
      if (!key) continue;
      models.forEach((m, idx) => {
        const v = num(r[m.col]);
        if (v !== undefined) parts[idx][key] = r1(v);
      });
    }

    const rows: LeaderboardRow[] = [];
    models.forEach((m, idx) => {
      const score = totals[idx];
      if (score === undefined) return;
      rows.push({ model: m.name, score, metrics: parts[idx] });
    });
    return checked(rows, 2);
  },
};

export default board;
