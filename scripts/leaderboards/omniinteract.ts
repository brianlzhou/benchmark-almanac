// OmniInteract evaluates streaming omni-modal models on live video-audio interaction timing and answer quality across 1Q1A and 1QnA slots.
// Reads Table 3 from the OmniInteract arXiv HTML paper, reporting All Global IA-QTF1 (0 to 1) as headline with Real-time, Proactive, Nested, and 1QnA in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2605.26485';

const board: Leaderboard = {
  benchmark: 'omniinteract',
  url: 'https://arxiv.org/abs/2605.26485',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'All Global IA-QTF1 score (0 to 1, higher is better) across all 1,430 streaming interaction slots from Table 3.',
  parts: {
    realtime: '1Q1A Real-time',
    proactive: '1Q1A Proactive',
    nested: '1Q1A Nested',
    oneQna: '1QnA',
  },
  stats: {
    oneQ1aGlobal: { name: '1Q1A Global IA-QTF1', unit: 'score', better: 'higher' },
  },
  aliases: {
    'MiniCPM-o 4.5': 'minicpm-o-4-5',
    'Qwen3.5-Omni Flash Realtime': 'qwen3-5-omni-flash',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('All Global') && t[1]?.includes('Proactive'),
    );
    if (!table) throw new Error('OmniInteract Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[6]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const rt = num(r[1]); if (rt !== undefined) metrics.realtime = rt;
      const pr = num(r[2]); if (pr !== undefined) metrics.proactive = pr;
      const ns = num(r[3]); if (ns !== undefined) metrics.nested = ns;
      const g1 = num(r[4]); if (g1 !== undefined) metrics.oneQ1aGlobal = g1;
      const qna = num(r[5]); if (qna !== undefined) metrics.oneQna = qna;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
