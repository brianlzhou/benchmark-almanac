// Fashion-MNIST classifier benchmark table from Xiao et al. (2017, arXiv:1708.07747 Table 3).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/1708.07747';

const board: Leaderboard = {
  benchmark: 'fashion-mnist',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  stats: {
    mnistAcc: { name: 'MNIST test accuracy', unit: '%', better: 'higher', note: 'Reference accuracy of the same classifier on MNIST.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = flatPaperTables(await paperHtml(URL)).map(grid);
    const t = tables.find((tbl) => tbl[1]?.[0] === 'Classifier' && tbl[1]?.includes('Fashion'));
    if (!t) throw new Error('Fashion-MNIST Table 3 missing');
    const bestByClassifier = new Map<string, { score: number; mnist?: number }>();
    for (const r of t.slice(2)) {
      const model = (r[0] || '').trim();
      const fashion = Number(r[2]);
      const mnist = Number(r[3]);
      if (!model || !Number.isFinite(fashion)) continue;
      const pct = Number((fashion * 100).toFixed(2));
      const mnistPct = Number.isFinite(mnist) ? Number((mnist * 100).toFixed(2)) : undefined;
      const prev = bestByClassifier.get(model);
      if (!prev || pct > prev.score) {
        bestByClassifier.set(model, { score: pct, mnist: mnistPct });
      }
    }
    const out: LeaderboardRow[] = [];
    for (const [model, v] of bestByClassifier) {
      out.push({
        model,
        score: v.score,
        ...(v.mnist !== undefined ? { metrics: { mnistAcc: v.mnist } } : {}),
      });
    }
    return checked(out, 8);
  },
};

export default board;
