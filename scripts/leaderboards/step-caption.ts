// Step-Caption evaluates fine-grained audio captioning and comprehension across acoustic events, speech content and paralinguistic details.
// Table 1 of the benchmark-introducing Step-Audio-R1.5 Technical Report reports Step-Caption accuracy (%) for 6 audio models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.25719';

const board: Leaderboard = {
  benchmark: 'step-caption',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25719',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2604.25719 with robots.txt allowing HTML access.',
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.includes('Step-Caption') && g[0]?.includes('Step-SPQA'));
    if (!t) throw new Error('Step-Audio-R1.5 Table 1 not found');
    const col = t[0].indexOf('Step-Caption');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[col]);
      if (!model || score === undefined) continue;
      rows.push({ model, score });
    }
    return checked(rows, 6);
  },
};

export default board;
