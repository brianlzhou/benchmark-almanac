// Real Robot Challenge 2020 evaluates physical robotic manipulation policies moving a cube or cuboid to target poses.
// Table 2 (Phase 3 final cuboid challenge, 7 teams) is the headline, with Table 1 (Phase 2 cube challenge) Total Score attached in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2109.10957';
const snum = (s: string | undefined) => num((s ?? '').replace(/−/g, '-').replace(/\s+/g, ''));

const board: Leaderboard = {
  benchmark: 'real-robot-challenge-2020',
  static: 'paper',
  url: 'https://arxiv.org/abs/2109.10957',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2109.10957 with robots.txt allowing HTML access.',
  headline: 'Phase 3 final cuboid challenge Total Score across Levels 1 to 4 from Table 2, with Phase 2 cube challenge Total Score from Table 1 in stats.',
  parts: {
    level1: { name: 'Level 1 (Phase 3)', unit: 'score', better: 'higher' },
    level2: { name: 'Level 2 (Phase 3)', unit: 'score', better: 'higher' },
    level3: { name: 'Level 3 (Phase 3)', unit: 'score', better: 'higher' },
    level4: { name: 'Level 4 (Phase 3)', unit: 'score', better: 'higher' },
  },
  stats: {
    phase2Score: { name: 'Phase 2 Total Score (cube)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const rrcTables = ts.filter((g) => g[0]?.[1] === 'Team' && g[0]?.[6] === 'Total Score');
    if (rrcTables.length < 2) throw new Error('Real Robot Challenge 2020 Tables 1-2 not found');

    const phase2Map = new Map<string, number>();
    for (const r of rrcTables[0].slice(1)) {
      const m = (r[1] ?? '').trim();
      const s = snum(r[6]);
      if (m && s !== undefined) phase2Map.set(m, s);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of rrcTables[1].slice(1)) {
      const model = (r[1] ?? '').trim();
      const score = snum(r[6]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const l1 = snum(r[2]);
      const l2 = snum(r[3]);
      const l3 = snum(r[4]);
      const l4 = snum(r[5]);
      if (l1 !== undefined) metrics.level1 = l1;
      if (l2 !== undefined) metrics.level2 = l2;
      if (l3 !== undefined) metrics.level3 = l3;
      if (l4 !== undefined) metrics.level4 = l4;
      const p2 = phase2Map.get(model);
      if (p2 !== undefined) metrics.phase2Score = p2;
      // The challenge identifies submissions by assigned team names (Appendix B).
      rows.push({ model, submitter: model, score, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
