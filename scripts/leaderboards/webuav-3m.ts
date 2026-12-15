// WebUAV-3M (arXiv:2201.07425, Table V): aerial UAV single-object tracking benchmark across 43 baseline
// trackers on the WebUAV-3M test set, reporting Precision (%) with normalized Precision, AUC, complete AUC,
// and mean Accuracy in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2201.07425';
const pct = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'webuav-3m',
  static: 'paper',
  url: 'https://arxiv.org/abs/2201.07425',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Tracking Precision (%) on the WebUAV-3M test set across 43 baseline trackers from Table V, with normalized Precision, AUC, complete AUC, and mean Accuracy in stats.',
  stats: {
    nPre: { name: 'Normalized Precision (nPre)', unit: '%', better: 'higher' },
    auc: { name: 'Success AUC', unit: '%', better: 'higher' },
    cAuc: { name: 'Complete AUC (cAUC)', unit: '%', better: 'higher' },
    mAcc: { name: 'Mean Accuracy (mAcc)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 43 && t[0]?.length === 13 && t[0]?.[0] === 'Tracker' && t[1]?.[2] === 'Pre' && t[1]?.[6] === 'mAcc');
    if (!tbl) throw new Error('WebUAV-3M Table V not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '')
        .replace(/^\d+\.\s*/, '')
        .replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '')
        .trim();
      const pre = num(r[2]);
      if (!model || pre === undefined) continue;
      const metrics: Record<string, number> = {};
      const nPre = num(r[3]); if (nPre !== undefined) metrics.nPre = pct(nPre);
      const auc = num(r[4]); if (auc !== undefined) metrics.auc = pct(auc);
      const cAuc = num(r[5]); if (cAuc !== undefined) metrics.cAuc = pct(cAuc);
      const mAcc = num(r[6]); if (mAcc !== undefined) metrics.mAcc = pct(mAcc);
      rows.push({ model, score: pct(pre), metrics });
    }
    return checked(rows, 43);
  },
};

export default board;
