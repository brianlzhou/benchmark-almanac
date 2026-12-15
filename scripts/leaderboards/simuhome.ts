// The source reports no overall score. The headline is the plain mean of the 12 equal-sized parts, computed by this importer.
// SimuHome evaluates LLM smart-home agents across 600 episodes (50 episodes each across 12 feasible and infeasible query-type cells).
// Table 1 reports success rates (%) across all 12 query-type cells for 16 models, joined with Table 3 mean episode completion times (seconds) for 3 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.24282v2';
const r2 = (v: number) => Math.round(v * 100) / 100;

const CELLS: [string, string][] = [
  ['qt1F', 'QT1 Feasible'],
  ['qt1If', 'QT1 Infeasible'],
  ['qt2F', 'QT2 Feasible'],
  ['qt2If', 'QT2 Infeasible'],
  ['qt3F', 'QT3 Feasible'],
  ['qt3If', 'QT3 Infeasible'],
  ['qt41F', 'QT4-1 Feasible'],
  ['qt41If', 'QT4-1 Infeasible'],
  ['qt42F', 'QT4-2 Feasible'],
  ['qt42If', 'QT4-2 Infeasible'],
  ['qt43F', 'QT4-3 Feasible'],
  ['qt43If', 'QT4-3 Infeasible'],
];

const board: Leaderboard = {
  benchmark: 'simuhome',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.24282',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2509.24282 with robots.txt allowing HTML access.',
  aliases: {
    'Llama3.2-1B-it': 'llama-3-2-1b',
    'Llama3.2-3B-it': 'llama-3-2-3b',
  },
  headline: 'Table 1 reports success rates (%) across 12 equal-sized feasible and infeasible query-type cells (50 episodes each, 600 total) without an overall column, so this is the plain mean of all 12 cells.',
  parts: Object.fromEntries(CELLS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  stats: {
    meanTimeSec: { name: 'Mean episode completion time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t1 = ts.find((g) => g[0]?.[1] === 'QT1' && g[0]?.[11] === 'QT4-3' && g[1]?.[0] === 'Models');
    if (!t1) throw new Error('SimuHome Table 1 not found');

    const t3 = ts.find((g) => g[0]?.[1] === 'QT1' && g[0]?.[11] === 'QT4-3' && g[1]?.[0] === 'Model');
    const latencyByKey = new Map<string, number>();
    if (t3) {
      for (const r of t3.slice(2)) {
        const m = (r[0] ?? '').trim();
        const vals = r.slice(1, 13).map((c) => num(c));
        if (m && vals.every((v): v is number => v !== undefined)) {
          const avg = r2(vals.reduce((a, b) => a + b, 0) / vals.length);
          latencyByKey.set(m.toLowerCase().replace(/[^a-z0-9]/g, ''), avg);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(2)) {
      const rawModel = (r[0] ?? '').trim();
      if (!rawModel || r[0] === r[1]) continue;
      const vals = r.slice(1, 13).map((c) => num(c));
      if (!vals.every((v): v is number => v !== undefined)) continue;
      const metrics: Record<string, number> = {};
      CELLS.forEach(([k], i) => { metrics[k] = vals[i]; });
      const lat = latencyByKey.get(rawModel.toLowerCase().replace(/[^a-z0-9]/g, ''));
      if (lat !== undefined) metrics.meanTimeSec = lat;
      let model = rawModel;
      if (/^Gemini\s*2\.5-Flash$/i.test(rawModel)) model = 'Gemini 2.5 Flash (snapshot unspecified)';
      else if (/^Gemini\s*2\.5-Flash-Lite$/i.test(rawModel)) model = 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 16);
  },
};

export default board;
