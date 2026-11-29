// VisDial visual dialog results (MRR headline with R@1, R@5, R@10, and Mean Rank) from Das et al. (2016, arXiv:1611.08669 Table 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1611.08669';

const board: Leaderboard = {
  benchmark: 'visdial',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  notModels: /^Answer prior$/i,
  stats: {
    r1: { name: 'Recall@1', unit: '%', better: 'higher' },
    r5: { name: 'Recall@5', unit: '%', better: 'higher' },
    r10: { name: 'Recall@10', unit: '%', better: 'higher' },
    meanRank: { name: 'Mean rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t = tables.find((tbl) => tbl[0]?.[1] === 'Model' && tbl[0]?.[2] === 'MRR' && tbl[0]?.includes('R@10'));
    if (!t) throw new Error('VisDial Table 1 missing');
    const out: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[1] || '').trim();
      const mrr = Number(r[2]);
      const r1 = Number(r[3]);
      const r5 = Number(r[4]);
      const r10 = Number(r[5]);
      const meanRank = Number(r[6]);
      if (!model || !Number.isFinite(mrr)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(r1)) metrics.r1 = r1;
      if (Number.isFinite(r5)) metrics.r5 = r5;
      if (Number.isFinite(r10)) metrics.r10 = r10;
      if (Number.isFinite(meanRank)) metrics.meanRank = meanRank;
      out.push({ model, score: mrr, metrics });
    }
    return checked(out, 10);
  },
};

export default board;
