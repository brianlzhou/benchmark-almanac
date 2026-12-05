// VL-RouterBench (Shanghai Jiao Tong University and HKUST-GZ, CVPR 2026 Highlight, arXiv:2512.23562):
// vision-language model routing benchmark covering 14 datasets (30,540 samples) over a 17-VLM pool.
// Parses Table 2 (Router Methods: Avg. Acc., Avg. Cost, Rank Score, and Throughput) from arXiv HTML.
// Excludes training-free upper/lower-bound baselines (Oracle, Strongest, Cheapest).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2512.23562';

function meanCell(raw: string): number {
  const cleaned = raw.replace(/\{?\s*\\pm[\s\S]*$/i, '').replace(/±[\s\S]*$/, '').trim();
  return numberCell(cleaned);
}

const board: Leaderboard = {
  benchmark: 'vl-routerbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.23562',
  feed: `${FEED} (Table 2)`,
  terms: PAPER_TERMS,
  notModels: /^(?:Oracle|Strongest|Cheapest)$/i,
  stats: {
    avgAccuracy: { name: 'Average accuracy', unit: '%', better: 'higher' },
    avgCost10k: { name: 'Average cost per 10K samples', unit: 'usd', better: 'lower' },
    throughput: { name: 'Throughput', unit: 'tokens/s', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const tbl = ts.find(
      (t) =>
        t.length >= 14 &&
        t[0]?.[0] === 'Router' &&
        t[0]?.some((c) => /Rank Score/i.test(c)) &&
        t[0]?.some((c) => /Throughput/i.test(c)),
    );
    if (!tbl) throw new Error('VL-RouterBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = r[0]?.trim();
      if (!name || r.length < 6) continue;
      // Skip section header rows (duplicated across all columns) and training-free baselines
      if (r[0] === r[1] || /^(?:Oracle|Strongest|Cheapest)$/i.test(name)) continue;

      const avgAccuracy = meanCell(r[1]);
      const avgCost10k = meanCell(r[2]);
      const score = meanCell(r[3]);
      const throughputK = meanCell(r[5]);

      rows.push({
        model: name,
        score,
        metrics: {
          avgAccuracy,
          avgCost10k,
          throughput: Math.round(throughputK * 1000),
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
