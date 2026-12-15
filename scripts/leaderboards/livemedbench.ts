// LiveMedBench evaluates LLMs on 2,756 multilingual clinical cases graded against case-specific rubrics.
// Table 4 reports Baseline (full LiveMedBench), Closed-Book and Open-Book percentages for 6 representative models, and Table 6 reports LiveMedBench scores (scaled to %) for 4 additional models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2602.10367v1';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'livemedbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.10367',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2602.10367 with robots.txt allowing HTML access.',
  stats: {
    closedBook: { name: 'Closed-book (Jan 2026 subset)', unit: '%', better: 'higher' },
    openBook: { name: 'Open-book with retrieval (Jan 2026 subset)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t4 = ts.find((g) => g[0]?.[0] === 'Mode' && g.some((r) => r[0] === 'Baseline') && g.some((r) => r[0] === 'Open-Book'));
    if (!t4) throw new Error('LiveMedBench Table 4 not found');

    const rBase = t4.find((r) => r[0] === 'Baseline')!;
    const rClosed = t4.find((r) => r[0] === 'Closed-Book');
    const rOpen = t4.find((r) => r[0] === 'Open-Book');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (let col = 1; col < t4[0].length; col++) {
      const model = (t4[0][col] ?? '').replace(/\s+/g, ' ').trim();
      const score = num(rBase[col]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const cb = rClosed ? num(rClosed[col]) : undefined;
      const ob = rOpen ? num(rOpen[col]) : undefined;
      if (cb !== undefined) metrics.closedBook = cb;
      if (ob !== undefined) metrics.openBook = ob;
      rows.push({ model, score, metrics });
      seen.add(model.toLowerCase());
    }

    const t6 = ts.find((g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'LiveMedBench') && g.some((r) => r[0] === 'HealthBench'));
    if (t6) {
      const rLive = t6.find((r) => r[0] === 'LiveMedBench')!;
      for (let col = 1; col < t6[0].length; col++) {
        const model = (t6[0][col] ?? '').replace(/\s+/g, ' ').trim();
        const frac = num(rLive[col]);
        if (!model || frac === undefined || seen.has(model.toLowerCase())) continue;
        rows.push({ model, score: r2(frac * 100) });
      }
    }
    return checked(rows, 10);
  },
};

export default board;
