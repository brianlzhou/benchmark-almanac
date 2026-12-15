// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// CXReasonBench evaluates structured multi-stage diagnostic reasoning on chest X-rays across Path 1 and Path 2.
// Tables 3 and 4 report overall greedy completion, depth, consistency and alignment scores for 12 vision-language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.18087';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'cxreasonbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.18087',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.18087 with robots.txt allowing HTML access.',
  aliases: {
    'Gemini-2.5-Flash': 'gemini-2-5-flash-apr-2025',
  },
  headline: 'The paper reports Path 1 (Table 3) and Path 2 (Table 4) greedy completion rates separately without a combined overall score, so this is the plain mean of both path completion rates.',
  parts: {
    path1Completion: { name: 'Path 1 completion', unit: '%', better: 'higher' },
    path2Completion: { name: 'Path 2 completion', unit: '%', better: 'higher' },
  },
  stats: {
    path1Depth: { name: 'Path 1 reasoning depth', unit: 'score', better: 'higher' },
    path1Consistency: { name: 'Path 1 consistency', unit: '%', better: 'higher' },
    path1Alignment: { name: 'Path 1 alignment', unit: '%', better: 'higher' },
    path2Depth: { name: 'Path 2 reasoning depth', unit: 'score', better: 'higher' },
    path2Consistency: { name: 'Path 2 consistency', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = inlinePaperTables(await paperHtml(FEED));
    const t3 = ts.find((g) => g[0]?.[0] === 'Path' && g[0]?.[1] === 'Model' && g[0]?.[2]?.includes('Completion'));
    const t4 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1]?.includes('Completion') && g[0]?.[2]?.includes('Depth (0-3)'));
    if (!t3 || !t4) throw new Error('CXReasonBench Table 3 or Table 4 not found');

    // First 12 rows of Table 3 are Path 1 (before Re-evaluated Path 1 repeats Gemini-2.5-Pro).
    const p1 = new Map<string, { comp: number; depth?: number; cons?: number; align?: number }>();
    for (const r of t3.slice(1)) {
      const model = (r[1] ?? '').trim();
      if (!model) continue;
      if (p1.has(model)) break;
      const comp = num(r[2]);
      if (comp === undefined) continue;
      p1.set(model, {
        comp,
        depth: num(r[3]),
        cons: num(r[4]),
        align: num(r[5]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.slice(1)) {
      const model = (r[0] ?? '').trim();
      const comp2 = num(r[1]);
      const d1 = p1.get(model);
      if (!model || comp2 === undefined || !d1) continue;
      const metrics: Record<string, number> = {
        path1Completion: d1.comp,
        path2Completion: comp2,
      };
      if (d1.depth !== undefined) metrics.path1Depth = d1.depth;
      if (d1.cons !== undefined) metrics.path1Consistency = d1.cons;
      if (d1.align !== undefined) metrics.path1Alignment = d1.align;
      const depth2 = num(r[2]);
      const cons2 = num(r[3]);
      if (depth2 !== undefined) metrics.path2Depth = depth2;
      if (cons2 !== undefined) metrics.path2Consistency = cons2;
      rows.push({
        model,
        setting: 'Greedy sampling',
        score: r2((d1.comp + comp2) / 2),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
