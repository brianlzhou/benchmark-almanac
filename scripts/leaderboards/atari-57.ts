// Arcade Learning Environment (Atari-57) median human-normalized score (%) from Rainbow (Hessel et al., 2017, arXiv:1710.02298 Table 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1710.02298';

const board: Leaderboard = {
  benchmark: 'atari-57',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  parts: {
    humanStarts: { name: 'Human starts', group: 'Evaluation protocol' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t = tables.find((tbl) => tbl[0]?.[0] === 'Agent' && tbl[0]?.includes('no-ops'));
    if (!t) throw new Error('Atari-57 Rainbow Table 1 missing');
    const out: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] || '').replace(/\s*\(\*\)\s*$/, '').trim();
      const noOps = Number((r[1] || '').replace(/%/g, '').trim());
      const humanStarts = Number((r[2] || '').replace(/%/g, '').trim());
      if (!model || !Number.isFinite(noOps)) continue;
      out.push({
        model,
        score: noOps,
        ...(Number.isFinite(humanStarts) ? { metrics: { humanStarts } } : {}),
      });
    }
    return checked(out, 6);
  },
};

export default board;
