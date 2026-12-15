// AMMLU (Arabic MMLU) evaluates Arabic multitask knowledge across STEM, Humanities, Social Sciences, and Others.
// Reads Table 8 from the AceGPT arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.12053';

const board: Leaderboard = {
  benchmark: 'ammlu',
  url: 'https://arxiv.org/abs/2309.12053',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    stem: 'STEM',
    humanities: 'Humanities',
    socialSciences: 'Social Sciences',
    others: 'Others',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.includes('Arabic MMLU') && t[1]?.includes('STEM'));
    if (!table) throw new Error('AMMLU Table 8 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = r[0]?.trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const stem = num(r[2]); if (stem !== undefined) metrics.stem = stem;
      const hum = num(r[3]); if (hum !== undefined) metrics.humanities = hum;
      const soc = num(r[4]); if (soc !== undefined) metrics.socialSciences = soc;
      const oth = num(r[5]); if (oth !== undefined) metrics.others = oth;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    return checked(rows, 8);
  },
};

export default board;
