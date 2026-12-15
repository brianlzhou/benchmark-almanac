// Procedurally Generated Matrices (PGM) evaluates abstract visual reasoning by selecting the missing panel in a matrix from eight candidates.
// Table 1 (left panel) reports test accuracy (%) on the neutral split for 6 neural architectures (WReN, Wild-ResNet, ResNet-50, LSTM, CNN + MLP and Blind ResNet).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1807.04225v1';

const board: Leaderboard = {
  benchmark: 'procedurally-generated-matrices',
  static: 'paper',
  url: 'https://arxiv.org/abs/1807.04225',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1807.04225 with robots.txt allowing HTML access.',
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Test (%)' && g.some((r) => r[0] === 'WReN'));
    if (!t) throw new Error('PGM Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      rows.push({ model, setting: 'Neutral split', score });
    }
    return checked(rows, 6);
  },
};

export default board;
