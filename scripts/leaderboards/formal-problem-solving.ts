// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// Formal Problem-Solving tests answer synthesis and formal Lean 4 proof construction across FormalMath500, MiniF2F-Solving and PutnamBench-Solving.
// Table 1 reports Solved (%), Proven (%) and NE-Submitted (%) across all three datasets for five models (six method configurations).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.04528';
const r2 = (v: number) => Math.round(v * 100) / 100;

function datasetKey(raw: string): 'formalMath500' | 'miniF2fSolving' | 'putnamBenchSolving' | undefined {
  const s = raw.replace(/\s+/g, ' ').toLowerCase();
  if (s.includes('formal') && s.includes('500')) return 'formalMath500';
  if (s.includes('minif2f')) return 'miniF2fSolving';
  if (s.includes('putnambench')) return 'putnamBenchSolving';
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'formal-problem-solving',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.04528',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.04528 with robots.txt allowing HTML access.',
  headline: 'The paper reports FormalMath500, MiniF2F-Solving and PutnamBench-Solving separately without a combined average, so this is the plain mean of Solved (%) across all three datasets from Table 1.',
  parts: {
    formalMath500: { name: 'FormalMath500', unit: '%', better: 'higher' },
    miniF2fSolving: { name: 'MiniF2F-Solving', unit: '%', better: 'higher' },
    putnamBenchSolving: { name: 'PutnamBench-Solving', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Framework' && g[0]?.[1] === 'Dataset' && g[0]?.[3] === 'Model');
    if (!t) throw new Error('Formal Problem-Solving Table 1 not found');

    const grouped = new Map<string, { model: string; setting: string; scores: Record<string, number> }>();
    for (const r of t.slice(1)) {
      const fw = (r[0] ?? '').trim();
      const dk = datasetKey(r[1] ?? '');
      const method = (r[2] ?? '').trim();
      const model = (r[3] ?? '').trim();
      const solved = num(r[4]);
      if (!dk || !model || solved === undefined) continue;
      const setting = `${fw}, ${method}`;
      const key = `${model}|${setting}`;
      const rec = grouped.get(key) ?? { model, setting, scores: {} };
      rec.scores[dk] = solved;
      grouped.set(key, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const rec of grouped.values()) {
      const { formalMath500, miniF2fSolving, putnamBenchSolving } = rec.scores;
      if (formalMath500 === undefined || miniF2fSolving === undefined || putnamBenchSolving === undefined) continue;
      rows.push({
        model: rec.model,
        setting: rec.setting,
        score: r2((formalMath500 + miniF2fSolving + putnamBenchSolving) / 3),
        metrics: { formalMath500, miniF2fSolving, putnamBenchSolving },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
