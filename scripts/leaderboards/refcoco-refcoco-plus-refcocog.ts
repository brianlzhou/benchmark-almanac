// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by this importer.
// RefCOCO, RefCOCO+ and RefCOCOg evaluate referring expression comprehension accuracy (%) on COCO images.
// Table 2 reports accuracy across RefCOCO Test A/B, RefCOCO+ Test A/B and RefCOCOg Validation for 4 models under both ground-truth and detected bounding boxes (8 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1608.00272';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'refcoco-refcoco-plus-refcocog',
  static: 'paper',
  url: 'https://arxiv.org/abs/1608.00272',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1608.00272 with robots.txt allowing HTML access.',
  headline: 'Table 2 reports comprehension accuracy (%) separately for RefCOCO Test A/B, RefCOCO+ Test A/B and RefCOCOg Validation without an overall column, so this is the plain mean of the five splits.',
  parts: {
    refcocoTestA: { name: 'RefCOCO Test A', unit: '%', better: 'higher' },
    refcocoTestB: { name: 'RefCOCO Test B', unit: '%', better: 'higher' },
    refcocoPlusTestA: { name: 'RefCOCO+ Test A', unit: '%', better: 'higher' },
    refcocoPlusTestB: { name: 'RefCOCO+ Test B', unit: '%', better: 'higher' },
    refcocogVal: { name: 'RefCOCOg Validation', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'RefCOCO' && g[0]?.[3] === 'RefCOCO+' && g[0]?.[5] === 'RefCOCOg');
    if (!t) throw new Error('RefCOCO Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').replace(/\[\s*\d+\s*\]/g, '').trim();
      if (!raw) continue;
      const isDet = /\(det\)$/i.test(raw);
      let model = raw.replace(/\(det\)$/i, '').trim();
      if (model === 'Baseline') model = 'Mao et al. Baseline';
      const setting = isDet ? 'Detected boxes' : 'Ground-truth boxes';
      const a = num(r[1]);
      const b = num(r[2]);
      const pa = num(r[3]);
      const pb = num(r[4]);
      const g = num(r[5]);
      if (a === undefined || b === undefined || pa === undefined || pb === undefined || g === undefined) continue;
      rows.push({
        model,
        setting,
        score: r2((a + b + pa + pb + g) / 5),
        metrics: { refcocoTestA: a, refcocoTestB: b, refcocoPlusTestA: pa, refcocoPlusTestB: pb, refcocogVal: g },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
