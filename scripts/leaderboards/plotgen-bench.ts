import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2601.11525';

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude-Sonnet-4-20250514-Thinking': { model: 'Claude Sonnet 4', setting: 'Thinking' },
  'Claude-3.7-Sonnet-20250219-Thinking': { model: 'Claude 3.7 Sonnet', setting: 'Thinking' },
  'GPT-5-2025-08-07': { model: 'GPT-5' },
  'GPT-4o-2024-11-20': { model: 'GPT-4o (Nov 2024)' },
  'GPT-4o-Mini-2024-07-18': { model: 'GPT-4o mini' },
};

export default {
  benchmark: 'plotgen-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PlotGen-Bench (arXiv:${ARXIV}) HTML Tables 2, 5, and 6, licensed under CC BY 4.0.`,
  headline:
    'Overall GPT-4o visual quality score (0 to 100 macro-average across eight static plot categories, excluding Animation) on PlotGen-Bench from Table 2, with all nine plot types in parts and code pass rate (Table 5) and true-animation probability (Table 6) in stats.',
  parts: {
    distribution: { name: 'Distribution', group: 'Plot Type' },
    comparison: { name: 'Comparison', group: 'Plot Type' },
    trend: { name: 'Trend', group: 'Plot Type' },
    composition: { name: 'Composition', group: 'Plot Type' },
    correlation: { name: 'Correlation', group: 'Plot Type' },
    flow: { name: 'Flow', group: 'Plot Type' },
    dimension: { name: 'Dimension', group: 'Plot Type' },
    enhancement: { name: 'Enhancement', group: 'Plot Type' },
    animation: { name: 'Animation', group: 'Plot Type' },
  },
  stats: {
    codePassRate: { name: 'Code Pass Rate', unit: '%', better: 'higher' },
    trueAnimationRate: { name: 'True-Animation Probability', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /PlotGen-Bench/i.test(x.caption),
    );
    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /Code pass-rate/i.test(x.caption),
    );
    const t6 = tables.find(
      (x) => /Table 6\b/i.test(x.caption) && /animation/i.test(x.caption),
    );
    if (!t2) throw new Error('plotgen-bench: Table 2 not found');

    const passMap = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const v = firstNum(r[10]);
        if (raw && v !== undefined) passMap.set(normKey(raw), v);
      }
    }

    const animMap = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const v = firstNum(r[1]);
        if (raw && v !== undefined) animMap.set(normKey(raw), v);
      }
    }

    const partKeys = [
      'distribution',
      'comparison',
      'trend',
      'composition',
      'correlation',
      'flow',
      'dimension',
      'enhancement',
      'animation',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:open-source|closed-source)/i.test(raw)) continue;

      const overall = firstNum(r[10]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }
      const k = normKey(raw);
      const pr = passMap.get(k);
      if (pr !== undefined) metrics.codePassRate = round(pr, 2);
      const ta = animMap.get(k);
      if (ta !== undefined) metrics.trueAnimationRate = round(ta, 2);

      const mapped = MODEL_MAP[raw];
      const model = mapped ? mapped.model : guardSnapshot(raw);
      const row: LeaderboardRow = {
        model,
        score: round(overall, 2),
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 18) throw new Error(`plotgen-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
