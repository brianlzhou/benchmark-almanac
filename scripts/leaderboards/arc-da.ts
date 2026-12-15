// ARC-DA tests direct-answer science question answering without multiple-choice options.
// Reads Table 3 (Test set results) from the ARC-DA arXiv HTML paper, using GENIE crowdsourced score (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2102.03315';

const board: Leaderboard = {
  benchmark: 'arc-da',
  url: 'https://arxiv.org/abs/2102.03315',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  stats: {
    f1: { name: 'Token F1', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[1]?.includes('GENIE') && t[1]?.includes('ROUGE-L'));
    if (!table) throw new Error('ARC-DA Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const raw = r[0]?.trim();
      if (!raw) continue;
      const gMatch = (r[1] ?? '').match(/^(\d+(?:\.\d+)?)(?:\{\}\^\{\+(\d+(?:\.\d+)?)\}_\{-(\d+(?:\.\d+)?)\})?/);
      if (!gMatch) continue;
      const score = Number(gMatch[1]);
      const plus = gMatch[2] ? Number(gMatch[2]) : undefined;
      const minus = gMatch[3] ? Number(gMatch[3]) : undefined;
      const split = raw.split(/\s*\+\s*/);
      const model = split[0].trim();
      const setting = split.slice(1).join(' + ').trim() || undefined;
      const metrics: Record<string, number> = {};
      const f1 = num(r[2]); if (f1 !== undefined) metrics.f1 = f1;
      const rougeL = num(r[3]); if (rougeL !== undefined) metrics.rougeL = rougeL;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(plus !== undefined && minus !== undefined ? { low: score - minus, high: score + plus } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 5);
  },
};

export default board;
