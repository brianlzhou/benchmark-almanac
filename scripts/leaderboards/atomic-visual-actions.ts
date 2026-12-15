// Atomic Visual Actions (AVA) evaluates spatio-temporal localization of atomic human actions in video.
// Reads Table 4 (Frame-mAP @ IoU 0.5 on AVA) from the AVA arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1705.08421';

const board: Leaderboard = {
  benchmark: 'atomic-visual-actions',
  url: 'https://arxiv.org/abs/1705.08421',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('AVA') && t[0]?.includes('JHMDB'));
    if (!table) throw new Error('AVA Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const arch = r[0]?.trim();
      const mode = r[1]?.trim();
      const score = num(r[4]);
      if (!arch || !mode || score === undefined) continue;
      rows.push({
        model: `I3D/Faster-RCNN ${arch}`,
        setting: mode,
        score,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
