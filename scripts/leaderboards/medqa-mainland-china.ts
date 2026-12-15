// MedQA (Mainland China / MCMLE) evaluates medical question answering on simplified Chinese medical licensing exam questions.
// Reads Table 7 from the MedQA arXiv HTML paper, reporting Test accuracy (%) with Dev accuracy in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2009.13081';

const board: Leaderboard = {
  benchmark: 'medqa-mainland-china',
  url: 'https://arxiv.org/abs/2009.13081',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Test split accuracy (%) on the MedQA Mainland China (MCMLE) medical licensing exam from Table 7, with Dev accuracy in stats.',
  stats: {
    dev: { name: 'Dev accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Methods' && t[0]?.[1] === 'Dev' && t[0]?.[2] === 'Test',
    );
    if (!table) throw new Error('MedQA MCMLE Table 7 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Chance$/i.test(model)) continue;
      const dev = num(r[1]);
      const test = num(r[2]);
      if (test === undefined) continue;
      rows.push({
        model,
        score: test,
        ...(dev !== undefined ? { metrics: { dev } } : {}),
      });
    }
    return checked(rows, 8);
  },
};

export default board;
