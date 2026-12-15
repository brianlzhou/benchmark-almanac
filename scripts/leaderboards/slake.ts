// SLAKE (arXiv:2102.09542, Tables 4 and 5): bilingual medical visual question answering accuracy (%)
// on English vision-only questions (Table 4 headline, with open-ended and closed-ended in parts) and
// knowledge-based ablation accuracy (Table 5) attached in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2102.09542';

const board: Leaderboard = {
  benchmark: 'slake',
  static: 'paper',
  url: 'https://arxiv.org/abs/2102.09542',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'English vision-only overall accuracy (%) from Table 4, with open-ended and closed-ended splits in parts and Table 5 knowledge-based accuracy in stats.',
  parts: {
    openEnded: 'Open-ended (Vision-only)',
    closedEnded: 'Closed-ended (Vision-only)',
  },
  stats: {
    knowledgeBased: { name: 'Knowledge-based split accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const tVision = grids.find((t) => t.length >= 4 && t[0]?.[0] === 'Language' && t[0]?.[2] === 'Overall' && t[0]?.length === 5);
    const tKnow = grids.find((t) => t.length >= 4 && t[0]?.[0] === 'Language' && t[0]?.[2] === 'Overall' && t[0]?.length === 3);
    if (!tVision || !tKnow) throw new Error('SLAKE Tables 4 and 5 not found');

    const knowMap = new Map<string, number>();
    for (const r of tKnow.slice(1)) {
      if ((r[0] ?? '').trim() !== 'English') continue;
      const model = (r[1] ?? '').replace(/\s+/g, ' ').trim();
      const overall = num(r[2]);
      if (model && overall !== undefined) knowMap.set(model, overall);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tVision.slice(2)) {
      if ((r[0] ?? '').trim() !== 'English') continue;
      const model = (r[1] ?? '').replace(/\s+/g, ' ').trim();
      const overall = num(r[2]);
      if (!model || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const oe = num(r[3]); if (oe !== undefined) metrics.openEnded = oe;
      const ce = num(r[4]); if (ce !== undefined) metrics.closedEnded = ce;
      const kb = knowMap.get(model); if (kb !== undefined) metrics.knowledgeBased = kb;
      rows.push({ model, score: overall, metrics });
    }
    return checked(rows, 2);
  },
};

export default board;
