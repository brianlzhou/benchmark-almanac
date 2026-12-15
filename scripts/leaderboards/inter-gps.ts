// Inter-GPS (Geometry3K) evaluates high-school plane geometry problem solving combining diagram parsing and formal text reasoning.
// Reads Table 5 from the Inter-GPS arXiv HTML paper, taking All accuracy (%) as headline with nine geometry problem categories in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2105.04165';

const board: Leaderboard = {
  benchmark: 'inter-gps',
  url: 'https://arxiv.org/abs/2105.04165',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    angle: 'Angle',
    length: 'Length',
    area: 'Area',
    ratio: 'Ratio',
    line: 'Line',
    triangle: 'Triangle',
    quad: 'Quad',
    circle: 'Circle',
    other: 'Other',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Method' && t[0]?.includes('Angle') && t[0]?.includes('Triangle'),
    );
    if (!table) throw new Error('Inter-GPS Table 5 missing');
    const keys = ['angle', 'length', 'area', 'ratio', 'line', 'triangle', 'quad', 'circle', 'other'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = (r[0] ?? '').replace(/\s+[A-Z][a-z]+ et al\.\s*\(\d{4}\)/g, '').replace(/\s*\(ours\)/i, '').trim();
      if (!raw || /^(?:Random|Human(?:\s+Expert)?)$/i.test(raw)) continue;
      const score = num(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model: raw, score, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
