// GemBench evaluates vision-language robotic manipulation policies across four generalization levels in RLBench.
// Table 2 of arXiv:2410.01345 reports success rates (%) across L1 through L4 for 6 manipulation policies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2410.01345';
const round2 = (v: number) => Math.round(v * 100) / 100;

const leadingNum = (s: string) => {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'gembench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.01345',
  feed,
  terms: 'The authors publish Table 2 on arXiv. https://arxiv.org/abs/2410.01345',
  parts: {
    l1: { name: 'Level 1 (Novel placements)', group: 'Generalization level' },
    l2: { name: 'Level 2 (Novel rigid objects)', group: 'Generalization level' },
    l3: { name: 'Level 3 (Novel articulated objects)', group: 'Generalization level' },
    l4: { name: 'Level 4 (Long-horizon tasks)', group: 'Generalization level' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find((t) =>
      t[0]?.includes('Method') &&
      t[0]?.includes('L1') &&
      t[0]?.includes('L2') &&
      t[0]?.includes('L3') &&
      t[0]?.includes('L4'),
    );
    if (!t2) throw new Error('Missing GemBench Table 2');

    const rows: LeaderboardRow[] = [];
    for (const cells of t2.slice(1)) {
      const model = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 5) continue;
      const vals = [1, 2, 3, 4].map((i) => leadingNum(cells[i] ?? ''));
      if (vals.some((v) => !Number.isFinite(v))) continue;
      rows.push({
        model,
        score: round2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics: { l1: vals[0], l2: vals[1], l3: vals[2], l4: vals[3] },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
