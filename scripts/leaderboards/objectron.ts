// Objectron evaluates 3D object bounding box prediction across nine everyday object categories in short object-centric videos.
// Reads Table 2(a) from the Objectron arXiv HTML paper, reporting unweighted mean AP at 0.5 3D IoU (%) across all nine categories.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2012.09988';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'objectron',
  url: 'https://arxiv.org/abs/2012.09988',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean AP at 0.5 3D IoU (%) across nine object categories from Table 2(a).',
  parts: {
    bike: 'Bike',
    book: 'Book',
    bottle: 'Bottle',
    camera: 'Camera',
    cerealBox: 'Cereal Box',
    chair: 'Chair',
    cup: 'Cup',
    laptop: 'Laptop',
    shoe: 'Shoe',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid).filter(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('bike') && t[0]?.includes('shoe'),
    );
    const table = tables[0];
    if (!table) throw new Error('Objectron Table 2(a) missing');
    const keys = ['bike', 'book', 'bottle', 'camera', 'cerealBox', 'chair', 'cup', 'laptop', 'shoe'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      const vals = keys.map((_, i) => num(r[i + 1]));
      if (!model || vals.some((v) => v === undefined)) continue;
      const pcts = (vals as number[]).map((v) => r2(v * 100));
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = pcts[i]; });
      rows.push({
        model,
        score: r2(pcts.reduce((a, b) => a + b, 0) / pcts.length),
        metrics,
      });
    }
    return checked(rows, 2);
  },
};

export default board;
