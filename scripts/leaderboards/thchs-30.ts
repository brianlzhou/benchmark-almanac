// THCHS-30 (arXiv:1512.01882, Table 3): Mandarin Chinese speech recognition benchmark reporting
// word-task Character Error Rate (CER%, lower is better) and phone-task Phone Error Rate (PER%) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1512.01882';

const board: Leaderboard = {
  benchmark: 'thchs-30',
  static: 'paper',
  url: 'https://arxiv.org/abs/1512.01882',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Word-task Character Error Rate (CER%, lower is better) on THCHS-30 clean and noisy test conditions from Table 3, with Phone Error Rate (PER%) in stats.',
  stats: {
    per: { name: 'Phone Error Rate (PER)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 6 && t[0]?.[0] === 'Condition' && /CER%/i.test(t[0]?.[1] ?? '') && /PER%/i.test(t[0]?.[2] ?? ''));
    if (!tbl) throw new Error('THCHS-30 Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const cond = (r[0] ?? '').trim();
      const cer = num(r[1]);
      const per = num(r[2]);
      if (!cond || cer === undefined) continue;
      const isGmm = /^GMM\b/i.test(cond);
      const model = isGmm ? 'THCHS-30 GMM Baseline' : 'THCHS-30 DNN Baseline';
      const setting = cond.replace(/^(?:GMM|DNN)\s+/i, '').trim() || cond;
      rows.push({
        model,
        setting,
        score: cer,
        ...(per !== undefined ? { metrics: { per } } : {}),
      });
    }
    return checked(rows, 5);
  },
};

export default board;
