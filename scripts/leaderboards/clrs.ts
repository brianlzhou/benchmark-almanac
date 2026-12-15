// CLRS tests algorithmic reasoning across 30 classical algorithms grouped into eight algorithm classes.
// Table 1 reports test micro-F1 scores across the eight classes and the overall average for five neural architectures.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2205.15659v2';

const ROW_KEYS: Record<string, string> = {
  'Divide & Conquer': 'divideAndConquer',
  'Dynamic Prog.': 'dynamicProgramming',
  Geometry: 'geometry',
  Graphs: 'graphs',
  Greedy: 'greedy',
  Search: 'search',
  Sorting: 'sorting',
  Strings: 'strings',
};

const board: Leaderboard = {
  benchmark: 'clrs',
  static: 'paper',
  url: 'https://arxiv.org/abs/2205.15659',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2205.15659 with robots.txt allowing HTML access.',
  parts: {
    divideAndConquer: { name: 'Divide and Conquer', unit: '%', better: 'higher' },
    dynamicProgramming: { name: 'Dynamic Programming', unit: '%', better: 'higher' },
    geometry: { name: 'Geometry', unit: '%', better: 'higher' },
    graphs: { name: 'Graphs', unit: '%', better: 'higher' },
    greedy: { name: 'Greedy', unit: '%', better: 'higher' },
    search: { name: 'Search', unit: '%', better: 'higher' },
    sorting: { name: 'Sorting', unit: '%', better: 'higher' },
    strings: { name: 'Strings', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Algorithm' && g.some((r) => r[0] === 'Overall average'));
    if (!t) throw new Error('CLRS Table 1 not found');

    const models = t[0].slice(1).map((s) => s.trim());
    const overallRow = t.find((r) => r[0] === 'Overall average')!;
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const score = num(overallRow[i + 1]);
      if (!models[i] || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const r of t.slice(1)) {
        const key = ROW_KEYS[(r[0] ?? '').trim()];
        if (!key) continue;
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[key] = v;
      }
      rows.push({ model: models[i], score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
