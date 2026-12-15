// SQuALITY (arXiv:2205.11465, Table 4): question-focused long-document summarization benchmark
// reporting automatic ROUGE-1 (%) alongside ROUGE-2, ROUGE-L, METEOR, and BERTScore in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2205.11465';

const board: Leaderboard = {
  benchmark: 'squality',
  static: 'paper',
  url: 'https://arxiv.org/abs/2205.11465',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Automatic ROUGE-1 score (%) on SQuALITY long-document summarization from Table 4, with ROUGE-2, ROUGE-L, METEOR, and BERTScore in stats.',
  stats: {
    rouge2: { name: 'ROUGE-2', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    meteor: { name: 'METEOR', unit: '%', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 5 && t[0]?.[0] === 'Model' && t[0]?.[2] === 'ROUGE-1' && t[0]?.[6] === 'BERTScore',
    );
    if (!tbl) throw new Error('SQuALITY Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').replace(/[∗*]/g, '').trim();
      if (!model || /^Human$/i.test(model)) continue;
      const r1 = num(r[2]);
      if (r1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const r2 = num(r[3]); if (r2 !== undefined) metrics.rouge2 = r2;
      const rL = num(r[4]); if (rL !== undefined) metrics.rougeL = rL;
      const met = num(r[5]); if (met !== undefined) metrics.meteor = met;
      const bs = num(r[6]); if (bs !== undefined) metrics.bertScore = bs;
      rows.push({ model, score: r1, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
