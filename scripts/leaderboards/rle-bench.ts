// RLE-Bench (Robotics & Learning Engineering Benchmark): 9 engineering tasks across 4 workflows.
// Reads the public leaderboard JSON export and computes workflow means and overall RLE Index (0 to 100) matching leaderboard.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://rle-bench.github.io/';
const FEED = 'https://rle-bench.github.io/assets/data/leaderboard.json';

const WORKFLOWS: { key: string; name: string; tasks: string[] }[] = [
  { key: 'interactiveControl', name: 'Interactive Control', tasks: ['task01', 'task02', 'task03'] },
  { key: 'policyDevelopment', name: 'Policy Development', tasks: ['task04', 'task05'] },
  { key: 'perceptionEstimation', name: 'Perception and Estimation', tasks: ['task06', 'task07'] },
  { key: 'mechanicalDesign', name: 'Mechanical Design', tasks: ['task08', 'task09'] },
];

interface RleModel {
  id: string;
  name: string;
  open?: boolean;
  harness?: string;
  baseline?: boolean;
}
interface TaskMeta {
  aggregate?: 'mean' | 'min' | 'weighted';
  splits?: unknown[];
  weights?: number[] | null;
}
interface CostEntry {
  cost?: number | null;
  cost_total?: number | null;
  hours?: number | null;
  hours_total?: number | null;
  output_tokens?: number | null;
  n_runs?: number | null;
}
interface Payload {
  generated_at?: string;
  models: RleModel[];
  tasks: Record<string, TaskMeta>;
  scores: Record<string, Record<string, number[]>>;
  costs?: Record<string, Record<string, CostEntry>>;
  results?: Record<string, Record<string, { score?: number | null }>>;
}

const validScore = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function taskScore(data: Payload, taskId: string, modelId: string): number | null {
  const reported = data.results?.[taskId]?.[modelId]?.score;
  if (validScore(reported)) return reported;
  const vals = data.scores?.[taskId]?.[modelId] ?? [];
  const meta = data.tasks?.[taskId];
  const expected = meta?.splits?.length ?? 0;
  if (!vals.length || (expected && vals.length !== expected) || !vals.every(validScore)) return null;
  if (meta?.aggregate === 'min') return Math.min(...vals);
  if (meta?.aggregate === 'weighted' && Array.isArray(meta.weights) && meta.weights.length === vals.length) {
    const tot = meta.weights.reduce((a, b) => a + b, 0);
    return tot > 0 ? vals.reduce((s, v, i) => s + v * meta.weights![i], 0) / tot : null;
  }
  return mean(vals);
}

const board: Leaderboard = {
  benchmark: 'rle-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub Pages JSON export for RLE-Bench; robots.txt allows all paths and the RLE-Bench repository is MIT-licensed.',
  harnesses: 'system',
  parts: Object.fromEntries(WORKFLOWS.map((w) => [w.key, { name: w.name, group: 'Workflow' }])),
  stats: {
    hoursPerRun: { name: 'Mean hours per run', unit: 'hours', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    if (!Array.isArray(data.models) || !data.models.length) throw new Error('RLE-Bench models missing');
    const date = data.generated_at?.slice(0, 10);
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (m.baseline) continue;
      const wfScores: number[] = [];
      const metrics: Record<string, number> = {};
      const runCosts: number[] = [];
      const runHours: number[] = [];
      let totalOutput = 0;
      let totalRuns = 0;
      let complete = true;
      for (const wf of WORKFLOWS) {
        const vals: number[] = [];
        for (const tid of wf.tasks) {
          const s = taskScore(data, tid, m.id);
          if (s === null) {
            complete = false;
            break;
          }
          vals.push(s);
          const c = data.costs?.[tid]?.[m.id];
          if (c) {
            if (typeof c.cost === 'number' && Number.isFinite(c.cost) && c.cost > 0) runCosts.push(c.cost);
            if (typeof c.hours === 'number' && Number.isFinite(c.hours) && c.hours > 0) runHours.push(c.hours);
            if (typeof c.output_tokens === 'number' && Number.isFinite(c.output_tokens) && c.output_tokens > 0 && typeof c.n_runs === 'number' && c.n_runs > 0) {
              totalOutput += c.output_tokens;
              totalRuns += c.n_runs;
            }
          }
        }
        if (!complete) break;
        const wfMean = mean(vals);
        wfScores.push(wfMean);
        metrics[wf.key] = Number((wfMean * 100).toFixed(2));
      }
      if (!complete || wfScores.length !== WORKFLOWS.length) continue;
      if (runHours.length) metrics.hoursPerRun = Number(mean(runHours).toFixed(3));
      rows.push({
        model: m.name,
        score: Number((mean(wfScores) * 100).toFixed(2)),
        harness: m.harness || undefined,
        open: typeof m.open === 'boolean' ? m.open : undefined,
        date,
        cost: runCosts.length ? mean(runCosts) : undefined,
        tokens: totalRuns > 0 ? Math.round(totalOutput / totalRuns) : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`RLE-Bench: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
