// SpatialSense (arXiv:1908.02660, Table 3): adversarial spatial relation recognition benchmark
// reporting overall testing accuracy (%) and per-predicate accuracies across nine spatial relations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1908.02660';

const PREDS: [string, string, number][] = [
  ['above', 'Above', 2],
  ['behind', 'Behind', 3],
  ['in', 'In', 4],
  ['inFrontOf', 'In front of', 5],
  ['nextTo', 'Next to', 6],
  ['on', 'On', 7],
  ['toLeftOf', 'To the left of', 8],
  ['toRightOf', 'To the right of', 9],
  ['under', 'Under', 10],
];

const board: Leaderboard = {
  benchmark: 'spatialsense-vqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/1908.02660',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall testing accuracy (%) on SpatialSense spatial relation recognition from Table 3, with per-predicate accuracies in parts.',
  parts: Object.fromEntries(PREDS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 9 && t[0]?.length === 11 && t[0]?.[0] === 'Model' && t[0]?.[1] === 'Overall' && t[0]?.[2] === 'above');
    if (!tbl) throw new Error('SpatialSense Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '').replace(/\s+\./g, '.').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const overall = num(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PREDS) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score: overall, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
