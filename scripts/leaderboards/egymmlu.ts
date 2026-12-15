// EgyMMLU evaluates multiple-choice subject knowledge in Egyptian Arabic.
// Table 1 (0-shot) and Appendix Table A.4 (5-shot) of the benchmark-introducing NileChat paper publish MMLU EGY accuracy (%) for 16 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.18383';

const board: Leaderboard = {
  benchmark: 'egymmlu',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.18383',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.18383 with robots.txt allowing HTML access.',
  headline: 'Egyptian Arabic MMLU accuracy (%) in 0-shot and 5-shot settings (Tables 1 and A.4)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const mmluTables = tables.filter(
      tbl => tbl[0]?.includes('MMLU') && tbl[1]?.includes('EGY') && tbl.length >= 16,
    );
    if (mmluTables.length < 2) throw new Error('NileChat EgyMMLU tables not found');

    const rows: LeaderboardRow[] = [];
    const pairs: [string[][], string][] = [
      [mmluTables[0], '0-shot'],
      [mmluTables[1], '5-shot'],
    ];
    for (const [t, setting] of pairs) {
      const col = t[0].findIndex((h, c) => h === 'MMLU' && t[1][c] === 'EGY');
      if (col < 0) throw new Error(`MMLU EGY column not found for ${setting}`);
      for (const r of t.slice(2)) {
        const model = (r[1] ?? '').trim();
        const score = num(r[col]);
        if (!model || score === undefined) continue;
        rows.push({ model, setting, score });
      }
    }
    return checked(rows);
  },
};

export default board;
