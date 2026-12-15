// StarCraft 2 Videos (arXiv:1812.01717, Table 2): Frechet Video Distance (FVD, lower is better)
// averaged across four StarCraft 2 scenarios at 64x64 and 128x128 resolutions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1812.01717';
const r1 = (v: number) => Math.round(v * 10) / 10;

const PARTS: [string, string, number][] = [
  ['mutb64', 'SCV-MUtB (64x64)', 3],
  ['mutb128', 'SCV-MUtB (128x128)', 4],
  ['cms64', 'SCV-CMS (64x64)', 5],
  ['cms128', 'SCV-CMS (128x128)', 6],
  ['brawl64', 'SCV-Brawl (64x64)', 7],
  ['brawl128', 'SCV-Brawl (128x128)', 8],
  ['rtwm64', 'SCV-RTwM (64x64)', 9],
  ['rtwm128', 'SCV-RTwM (128x128)', 10],
];

const board: Leaderboard = {
  benchmark: 'starcraft-2-videos',
  static: 'paper',
  url: 'https://arxiv.org/abs/1812.01717',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Frechet Video Distance (FVD, lower is better) across all four StarCraft 2 Videos scenarios at 64x64 and 128x128 resolutions from Table 2.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 5 && t[0]?.length === 11 && t[0]?.[0] === 'Model' && /SCV-MUtB/i.test(t[0]?.[3] ?? ''));
    if (!tbl) throw new Error('StarCraft 2 Videos Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      const vals = PARTS.map(([, , idx]) => num(r[idx]));
      if (!model || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      PARTS.forEach(([k], i) => { metrics[k] = nums[i]; });
      rows.push({
        model,
        score: r1(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
