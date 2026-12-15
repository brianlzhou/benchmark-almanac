// DominoBench evaluates multi-step physical chain-reaction reasoning from still images across 427 paired scenes (854 items).
// Table S2 reports the full DominoBench-1K leaderboard for 16 models under unaided (H0) headline with calculation-hint (H3) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.20385';

const board: Leaderboard = {
  benchmark: 'dominobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.20385',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.20385 with robots.txt allowing HTML access.',
  headline: 'Unaided (H0) DominoScore across 854 DominoBench-1K items from Table S2, with Calculation hint (H3) DominoScore in stats.',
  stats: {
    h3DominoScore: { name: 'Calculation hint (H3) DominoScore', unit: '%', better: 'higher' },
    exactAcc: { name: 'Exact scene accuracy (H0)', unit: '%', better: 'higher' },
    bothTwinsAcc: { name: 'Both twins correct (H0)', unit: '%', better: 'higher' },
    decidingPersonAcc: { name: 'Deciding-person accuracy (H0)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[8] === 'DominoScore' && g[1]?.[0] === 'Model' && g.length >= 16 && !g.some((r) => r[0]?.includes('DominoBench-124')));
    if (!t) throw new Error('DominoBench Table S2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const n = num(r[1]);
      if (!raw || n !== 854) continue;
      const open = raw.includes('†');
      const model = raw.replace(/\s*†\s*$/, '').trim();
      const h0 = num(r[8]);
      const h3 = num(r[9]);
      if (h0 === undefined) continue;
      const metrics: Record<string, number> = {};
      const ex = num(r[2]);
      const bt = num(r[4]);
      const dp = num(r[6]);
      if (h3 !== undefined) metrics.h3DominoScore = h3;
      if (ex !== undefined) metrics.exactAcc = ex;
      if (bt !== undefined) metrics.bothTwinsAcc = bt;
      if (dp !== undefined) metrics.decidingPersonAcc = dp;
      rows.push({ model, score: h0, ...(open ? { open: true } : {}), metrics });
    }
    return checked(rows, 16);
  },
};

export default board;
