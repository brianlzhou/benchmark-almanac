// TallyQA (arXiv:1810.12440, Table 3): open-ended visual counting benchmark reporting unweighted
// mean accuracy (%) across Test-Simple and Test-Complex splits, with per-split RMSE in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1810.12440';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'tallyqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/1810.12440',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean counting accuracy (%) across TallyQA Test-Simple and Test-Complex splits from Table 3, with per-split RMSE in stats.',
  parts: {
    testSimple: 'Test-Simple Accuracy',
    testComplex: 'Test-Complex Accuracy',
  },
  stats: {
    testSimpleRmse: { name: 'Test-Simple RMSE', unit: 'score', better: 'lower' },
    testComplexRmse: { name: 'Test-Complex RMSE', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 10 &&
          t[0]?.length === 7 &&
          /TallyQA Test-Simple/i.test(t[0]?.join(' ') ?? '') &&
          /TallyQA Test-Complex/i.test(t[0]?.join(' ') ?? ''),
      );
    if (!tbl) throw new Error('TallyQA Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+\./g, '.').trim();
      const sAcc = num(r[3]);
      const cAcc = num(r[5]);
      if (!model || sAcc === undefined || cAcc === undefined) continue;
      const metrics: Record<string, number> = { testSimple: sAcc, testComplex: cAcc };
      const sRmse = num(r[4]); if (sRmse !== undefined) metrics.testSimpleRmse = sRmse;
      const cRmse = num(r[6]); if (cRmse !== undefined) metrics.testComplexRmse = cRmse;
      rows.push({
        model,
        score: r2((sAcc + cAcc) / 2),
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
