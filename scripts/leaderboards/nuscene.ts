// nuScenes evaluates 3D object detection from autonomous driving sensor suites using the nuScenes Detection Score (NDS) and mAP.
// Reads Table 4 from the nuScenes arXiv HTML paper, reporting test-set NDS (%) as headline with mAP and error metrics in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1903.11027';

const board: Leaderboard = {
  benchmark: 'nuscene',
  url: 'https://arxiv.org/abs/1903.11027',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'nuScenes Detection Score (NDS %, higher is better) on the nuScenes test set from Table 4, with mAP and translation, scale, orientation, velocity, and attribute errors in stats.',
  stats: {
    map: { name: 'mAP', unit: '%', better: 'higher' },
    mAte: { name: 'mATE (m)', unit: 'score', better: 'lower' },
    mAse: { name: 'mASE (1-IoU)', unit: 'score', better: 'lower' },
    mAoe: { name: 'mAOE (rad)', unit: 'score', better: 'lower' },
    mAve: { name: 'mAVE (m/s)', unit: 'score', better: 'lower' },
    mAae: { name: 'mAAE (1-acc)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Method' && t[0]?.includes('NDS') && t[0]?.includes('mAP') && t[0]?.includes('mAAE'),
    );
    if (!table) throw new Error('nuScenes Table 4 missing');
    const nameMap: Record<string, string> = {
      MDIS: 'MonoDIS',
      PP: 'PointPillars',
    };
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]/g, '').replace(/[†*]/g, '').trim();
      const model = nameMap[raw] ?? raw;
      const nds = num(r[1]);
      if (!model || nds === undefined) continue;
      const metrics: Record<string, number> = {};
      const map = num(r[2]); if (map !== undefined) metrics.map = map;
      const mAte = num(r[3]); if (mAte !== undefined) metrics.mAte = mAte;
      const mAse = num(r[4]); if (mAse !== undefined) metrics.mAse = mAse;
      const mAoe = num(r[5]); if (mAoe !== undefined) metrics.mAoe = mAoe;
      const mAve = num(r[6]); if (mAve !== undefined) metrics.mAve = mAve;
      const mAae = num(r[7]); if (mAae !== undefined) metrics.mAae = mAae;
      rows.push({ model, score: nds, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
