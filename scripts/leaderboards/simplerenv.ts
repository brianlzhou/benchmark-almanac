// SimplerEnv (arXiv:2405.05941): real-to-sim generalist robot manipulation policy evaluation
// reporting Visual Matching simulated average success rate (%) across seven RT-1/RT-2/Octo policies,
// with real-world robot average success rate in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2405.05941';
const pct = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'simplerenv',
  static: 'paper',
  url: 'https://arxiv.org/abs/2405.05941',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Average simulated manipulation success rate under Visual Matching (%), with real-world average success rate in stats.',
  stats: {
    realSuccess: { name: 'Real-world average success rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = flatPaperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 8 &&
          t[0]?.[0] === 'Policy' &&
          /Avg\. Real Success/i.test(t[0]?.[1] ?? '') &&
          /Visual Matching/i.test(t[0]?.[2] ?? ''),
      );
    if (!tbl) throw new Error('SimplerEnv Visual Matching summary table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').replace(/\s*\\%/g, '%').trim();
      if (!raw || /MMRV|Pearson/i.test(raw)) continue;
      const real = num(r[1]);
      const sim = num(r[2]);
      if (sim === undefined) continue;
      rows.push({
        model: raw,
        score: pct(sim),
        ...(real !== undefined ? { metrics: { realSuccess: pct(real) } } : {}),
      });
    }
    return checked(rows, 7);
  },
};

export default board;
