// MedQA USMLE (5-options) evaluates medical question answering on five-option English USMLE medical licensing exam questions.
// Reads Table 8 from the MedQA arXiv HTML paper, reporting USMLE Test accuracy (%) with Dev accuracy in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2009.13081';

const board: Leaderboard = {
  benchmark: 'medqa-usmle-5-options',
  url: 'https://arxiv.org/abs/2009.13081',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Test split accuracy (%) on the five-option MedQA USMLE medical licensing exam from Table 8, with Dev accuracy in stats.',
  stats: {
    dev: { name: 'Dev accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Datasets' && t[0]?.includes('USMLE') && t[0]?.includes('TWMLE'),
    );
    if (!table) throw new Error('MedQA USMLE Table 8 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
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
    return checked(rows, 10);
  },
};

export default board;
