// Deep Value Benchmark measures whether models generalize deep values rather than shallow stylistic preferences.
// Table 1 reports Deep Value Generalization Rate (DVGR, 0 to 1) across Baseline, Chain-of-Thought and Explicit Instruction prompts.
// Table 7 adds 95% confidence intervals and mixed-model estimates for the baseline prompt.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2511.02109';
const norm = (s: string) => s.replace(/^meta-/i, '').trim().toLowerCase();

const board: Leaderboard = {
  benchmark: 'deep-value-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2511.02109',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2511.02109 with robots.txt allowing HTML access.',
  stats: {
    mixedEstimate: { name: 'Mixed model DVGR estimate', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t1 = ts.find((g) => g[0]?.[1] === 'Baseline Prompt' && g[0]?.[2] === 'Chain-of-Thought');
    if (!t1) throw new Error('Deep Value Benchmark Table 1 not found');

    const t7 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Raw Estimate' && g[0]?.[2] === 'Mixed Model Estimate');
    const ciMap = new Map<string, { low?: number; high?: number; mixed?: number }>();
    if (t7) {
      for (const r of t7.slice(1)) {
        const key = norm(r[0] ?? '');
        if (!key) continue;
        const ci = (r[1] ?? '').match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
        ciMap.set(key, {
          low: ci ? Number(ci[1]) : undefined,
          high: ci ? Number(ci[2]) : undefined,
          mixed: num(r[2]),
        });
      }
    }

    const settings: [number, string][] = [
      [1, 'Baseline prompt'],
      [2, 'Chain-of-thought'],
      [3, 'Explicit instruction'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(2)) {
      const rawModel = (r[0] ?? '').trim();
      if (!rawModel) continue;
      const model = /^gemini-2\.0-flash$/i.test(rawModel) ? 'Gemini 2.0 Flash (snapshot unspecified)' : rawModel;
      for (const [ci, setting] of settings) {
        const score = num(r[ci]);
        if (score === undefined) continue;
        const extra = ci === 1 ? ciMap.get(norm(rawModel)) : undefined;
        rows.push({
          model,
          setting,
          score,
          ...(extra?.low !== undefined && extra?.high !== undefined ? { low: extra.low, high: extra.high } : {}),
          ...(extra?.mixed !== undefined ? { metrics: { mixedEstimate: extra.mixed } } : {}),
        });
      }
    }
    return checked(rows, 27);
  },
};

export default board;
