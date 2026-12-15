// Moments in Time evaluates dynamic event recognition across one million three-second videos spanning 339 action classes.
// Reads Table I from the Moments in Time arXiv HTML paper, reporting validation Top-1 accuracy (%) with Top-5 accuracy in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1801.03150';

const board: Leaderboard = {
  benchmark: 'moments-in-time',
  url: 'https://arxiv.org/abs/1801.03150',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Validation Top-1 accuracy (%) on Moments in Time from Table I, with Top-5 accuracy in stats.',
  stats: {
    top5: { name: 'Top-5 accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('Modality') && t[0]?.includes('Top-1 (%)'),
    );
    if (!table) throw new Error('Moments in Time Table I missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Chance$/i.test(model)) continue;
      const modality = (r[1] ?? '').trim();
      const top1 = num(r[2]);
      const top5 = num(r[3]);
      if (top1 === undefined) continue;
      rows.push({
        model,
        ...(modality && modality !== '-' ? { setting: modality } : {}),
        score: top1,
        ...(top5 !== undefined ? { metrics: { top5 } } : {}),
      });
    }
    return checked(rows, 11);
  },
};

export default board;
