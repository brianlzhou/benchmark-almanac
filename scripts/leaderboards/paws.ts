// PAWS (arXiv:1904.01130, Table 8): paraphrase identification accuracy on PAWS-QQP for supervised
// and pretrain-plus-fine-tune models, with AUC in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1904.01130';

const board: Leaderboard = {
  benchmark: 'paws',
  static: 'paper',
  url: 'https://arxiv.org/abs/1904.01130',
  feed: FEED,
  terms: 'Static paper table from arXiv:1904.01130; arXiv non-exclusive distribution license.',
  headline: 'Paraphrase identification accuracy on PAWS-QQP across supervised and pretrain-plus-fine-tune settings, in percent, Table 8.',
  stats: {
    auc: { name: 'AUC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 8 &&
          /Models/i.test(t[0][0] ?? '') &&
          /Supervised/i.test(t[0].join(' ')) &&
          /Pretrain/i.test(t[0].join(' ')),
      );
    if (!tbl) throw new Error('arXiv:1904.01130 Table 8 not found');
    const rows: LeaderboardRow[] = [];
    let prevBase = '';
    for (let i = 2; i < tbl.length; i++) {
      const cells = tbl[i].map((c) => c.trim());
      let name = cells[0];
      if (!name) continue;
      if (name.startsWith('+') && prevBase) name = `${prevBase}${name}`;
      else prevBase = name;
      const supAcc = num(cells[1]);
      const supAuc = num(cells[2]);
      const preAcc = num(cells[3]);
      const preAuc = num(cells[4]);
      if (supAcc !== undefined) {
        rows.push({
          model: name,
          setting: 'Supervised',
          score: supAcc,
          metrics: supAuc !== undefined ? { auc: supAuc } : undefined,
        });
      }
      if (preAcc !== undefined) {
        rows.push({
          model: name,
          setting: 'Pretrain+Fine-tune',
          score: preAcc,
          metrics: preAuc !== undefined ? { auc: preAuc } : undefined,
        });
      }
    }
    return checked(rows, 14);
  },
};
export default board;
