// Atari 100k evaluates sample-efficient reinforcement learning across Atari games with 100,000 interaction steps.
// Reads Table 3 from the SimPLe arXiv HTML paper and computes the mean human-normalized score (%) across the 35 games with human baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1903.00374';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'atari-100k',
  url: 'https://arxiv.org/abs/1903.00374',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Mean human-normalized score (%) computed from Table 3 across the 35 Atari games with reported random and human baselines (100k steps).',
  stats: {
    medianHns: { name: 'Median human-normalized score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Game' && t[0]?.includes('SimPLe') && t[0]?.includes('PPO_100k') && t[0]?.includes('Rainbow_100k'));
    if (!table) throw new Error('Atari 100k Table 3 missing');
    const agents: { name: string; col: number }[] = [
      { name: 'SimPLe', col: 1 },
      { name: 'PPO', col: 3 },
      { name: 'Rainbow', col: 9 },
    ];
    const hns: Record<string, number[]> = { SimPLe: [], PPO: [], Rainbow: [] };
    for (const r of table.slice(1)) {
      const rand = num(r[15]);
      const hum = num(r[16]);
      if (rand === undefined || hum === undefined || hum === rand) continue;
      for (const a of agents) {
        const s = num(r[a.col]);
        if (s !== undefined) hns[a.name].push(((s - rand) / (hum - rand)) * 100);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const a of agents) {
      const vals = hns[a.name];
      if (vals.length < 30) throw new Error(`Too few Atari games for ${a.name}`);
      const sorted = [...vals].sort((x, y) => x - y);
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      rows.push({
        model: a.name,
        setting: '100k steps',
        score: r2(vals.reduce((x, y) => x + y, 0) / vals.length),
        metrics: { medianHns: r2(median) },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
