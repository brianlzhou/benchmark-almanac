// VCSum (arXiv:2305.05280, Table 7): Chinese abstractive meeting summarization benchmark reporting
// ROUGE-1 score alongside ROUGE-2 and ROUGE-L in stats (excluding oracle gold-segment rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.05280';

const board: Leaderboard = {
  benchmark: 'vcsum',
  static: 'paper',
  url: 'https://arxiv.org/abs/2305.05280',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Abstractive meeting summarization ROUGE-1 score on VCSum from Table 7, with ROUGE-2 and ROUGE-L in stats.',
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 8 && t[0]?.length === 4 && t[0]?.[0] === 'Method' && t[0]?.[1] === 'R1' && t[0]?.[3] === 'RL',
    );
    if (!tbl) throw new Error('VCSum Table 7 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Gold\b/i.test(model)) continue;
      const r1 = num(r[1]);
      if (r1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const r2 = num(r[2]); if (r2 !== undefined) metrics.rouge2 = r2;
      const rl = num(r[3]); if (rl !== undefined) metrics.rougeL = rl;
      rows.push({ model, score: r1, metrics });
    }
    return checked(rows, 6);
  },
};

export default board;
