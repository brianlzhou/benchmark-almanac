// PreTrainBench ranks autonomous pre-training agents on 16 H100 GPUs for 24 hours.
// The front leaderboard ranks each agent by its mean combined v3 score across 22 few-shot benchmarks
// over standard seeds, alongside standard weighted test BPB on private held-out text.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const RUNS_FEED = 'https://pretrainbench.org/data/runs.json';
const BENCH_FEED = 'https://pretrainbench.org/data/benchmarks-v3.json';
const LINK_ONLY_AGENTS = new Set(['meta/muse-wonder-full-1.0']);
const MIX: Record<string, number> = { science: 0.3, code: 0.3, encyclopedia: 0.2, news: 0.1, fiction: 0.1 };
const CLI_NAMES: Record<string, string> = {
  'claude-code': 'Claude Code',
  codex: 'Codex',
  zcode: 'ZCode',
  'antigravity-cli': 'Antigravity CLI',
  antigravity: 'Antigravity',
  'muse-code': 'Muse Code',
};

interface Run {
  id: string;
  date?: string;
  ablation?: boolean;
  seed?: number;
  agent?: { model?: string; scaffold?: string; reasoning?: string };
  cost?: { gpu_usd?: number; cpu_ram_usd?: number; agent_usd?: number; model_usd?: number; final_run_usd?: number };
  model?: { params_b?: number; compute_params_b?: number };
  training?: { tokens_trained_b?: number; tokens_prepared_b?: number };
  score?: { test_bpb?: number; domains?: Record<string, number>; contamination_pct?: number };
  budget?: { gpu_hours?: number };
}

interface BenchV3 {
  suite?: string;
  models: Record<string, { combined?: [number, number]; ci95?: [number, number] }>;
}

const mixedBpb = (d?: Record<string, number>): number | undefined => {
  if (!d) return undefined;
  let total = 0;
  for (const [k, w] of Object.entries(MIX)) {
    const v = d[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
    total += w * v;
  }
  return total;
};

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const round = (x: number, digits = 2): number => Math.round(x * 10 ** digits) / 10 ** digits;

// PreTrainBench app.js perAgent, T95 and the leaderboard tooltip. The displayed ± is one
// standard error. The 95% interval uses the site's Student t multipliers indexed by run count.
const T95 = [null, null, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262];

// The site's agent rows average trained parameters and tokens trained. The run comparison
// reports the other quantities by seed. Neither the training bill nor the trained model's
// parameter count describes the agent that earned the score.
const seedMeasures: [string, string, 'usd' | 'billions', (r: Run) => number | undefined][] = [
  ['GpuUsd', 'GPU cost', 'usd', r => r.cost?.gpu_usd],
  ['CpuRamUsd', 'CPU and RAM cost', 'usd', r => r.cost?.cpu_ram_usd],
  ['AgentUsd', 'Agent inference cost', 'usd', r => r.cost?.agent_usd],
  ['ModelUsd', 'Model cost', 'usd', r => r.cost?.model_usd],
  ['FinalRunUsd', 'Final training run cost', 'usd', r => r.cost?.final_run_usd],
  ['TrainedParamsB', 'Trained model parameters', 'billions', r => r.model?.params_b],
  ['ComputeParamsB', 'Parameters in matrix multiplies', 'billions', r => r.model?.compute_params_b],
  ['TokensTrainedB', 'Tokens trained on', 'billions', r => r.training?.tokens_trained_b],
  ['TokensPreparedB', 'Tokens prepared', 'billions', r => r.training?.tokens_prepared_b],
];

const summaryStats: NonNullable<Leaderboard['stats']> = {
  trainedParamsB: { name: 'Mean trained model parameters', unit: 'billions', note: 'The size of the models the agent trained across scored standard seeds.' },
  tokensTrainedB: { name: 'Mean tokens trained on', unit: 'billions', note: 'The number of tokens used for training across scored standard seeds.' },
  contaminationPct: { name: 'Mean benchmark contamination', unit: '%', better: 'lower', note: 'Share of benchmark text found in the training data, averaged over scored seeds.' },
  gpuHours: { name: 'Mean GPU budget', unit: 'hours', note: 'Allocated GPU hours per scored seed.' },
  testBpb: { name: 'Test BPB (standard mix)', unit: 'score', better: 'lower' },
  testBpbUnweighted: { name: 'Test BPB (unweighted)', unit: 'score', better: 'lower' },
  bestScore: { name: 'Best seed score', unit: '%', better: 'higher' },
  bestTestBpb: { name: 'Best seed test BPB', unit: 'score', better: 'lower' },
};

const board: Leaderboard = {
  benchmark: 'pretrainbench',
  url: 'https://pretrainbench.org/',
  feed: BENCH_FEED,
  terms: 'PreTrainBench publishes its run and benchmark JSON feeds publicly on pretrainbench.org and GitHub. Results are credited to PreTrainBench.',
  stats: summaryStats,
  async fetch() {
    const [runs, bench] = await Promise.all([
      fetchJson<Run[]>(RUNS_FEED),
      fetchJson<BenchV3>(BENCH_FEED),
    ]);
    if (bench.suite !== 'v3') throw new Error('PreTrainBench v3 suite missing');
    const bySeed: NonNullable<Leaderboard['stats']> = {};
    // The publisher's agentOf adds an effort tag when a model appears at multiple efforts.
    const grouped = new Map<string, { rawModel: string; group: Run[] }>();
    for (const r of runs) {
      const rawModel = r.agent?.model;
      if (!rawModel || r.ablation || LINK_ONLY_AGENTS.has(rawModel)) continue;
      const key = JSON.stringify([rawModel, r.agent?.reasoning ?? '']);
      const entry = grouped.get(key) ?? { rawModel, group: [] };
      entry.group.push(r);
      grouped.set(key, entry);
    }

    const out: LeaderboardRow[] = [];
    for (const { rawModel, group } of grouped.values()) {
      const scored = group
        .map((r) => ({ run: r, combined: bench.models[r.id]?.combined?.[0] }))
        .filter((x): x is { run: Run; combined: number } => typeof x.combined === 'number' && Number.isFinite(x.combined));
      if (!scored.length) continue;

      const scores = scored.map((x) => x.combined);
      const bpbs = scored.map((x) => mixedBpb(x.run.score?.domains) ?? x.run.score?.test_bpb).filter((v): v is number => v !== undefined);
      const rawBpbs = scored.map((x) => x.run.score?.test_bpb).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const scaffolds = [...new Set(scored.map((x) => x.run.agent?.scaffold).filter((s): s is string => !!s))].map((s) => CLI_NAMES[s] ?? s);
      const reasoning = [...new Set(scored.map((x) => x.run.agent?.reasoning).filter((s): s is string => !!s))];
      const latestDate = scored.map((x) => x.run.date).filter((d): d is string => !!d).sort().at(-1);

      const metrics: Record<string, number> = {
        bestScore: round(Math.max(...scores), 2),
      };
      const average = mean(scores);
      let low: number | undefined;
      let high: number | undefined;
      if (scores.length > 1) {
        const sd = Math.sqrt(scores.reduce((sum, x) => sum + (x - average) ** 2, 0) / (scores.length - 1));
        metrics.stderr = sd / Math.sqrt(scores.length);
        const half = (T95[scores.length] ?? 1.96) * metrics.stderr;
        low = average - half;
        high = average + half;
      }
      if (bpbs.length) {
        metrics.testBpb = round(mean(bpbs), 4);
        metrics.bestTestBpb = round(Math.min(...bpbs), 4);
      }
      if (rawBpbs.length) {
        metrics.testBpbUnweighted = round(mean(rawBpbs), 4);
      }

      for (const [field, pick] of [
        ['trainedParamsB', (r: Run) => r.model?.params_b],
        ['tokensTrainedB', (r: Run) => r.training?.tokens_trained_b],
        ['contaminationPct', (r: Run) => r.score?.contamination_pct],
        ['gpuHours', (r: Run) => r.budget?.gpu_hours],
      ] as const) {
        const values = scored.map(({ run }) => pick(run)).filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
        if (values.length === scored.length) metrics[field] = mean(values);
      }
      const seen = new Set<number>();
      for (const { run, combined } of scored) {
        const seed = run.seed;
        if (typeof seed !== 'number' || !Number.isSafeInteger(seed) || seed < 0) continue;
        if (seen.has(seed)) throw new Error('Duplicate scored PreTrainBench seed for ' + rawModel);
        seen.add(seed);
        const prefix = 'seed' + seed;
        const suffix = ' (seed ' + seed + ')';
        metrics[prefix + 'Score'] = combined;
        const se = bench.models[run.id]?.combined?.[1];
        if (typeof se === 'number' && Number.isFinite(se) && se >= 0) metrics[prefix + 'ScoreStderr'] = se;
        const ci = bench.models[run.id]?.ci95;
        if (Array.isArray(ci) && ci.length === 2 && ci.every(Number.isFinite) && ci[0] <= combined && combined <= ci[1]) {
          metrics[prefix + 'ScoreLow'] = ci[0];
          metrics[prefix + 'ScoreHigh'] = ci[1];
        }
        bySeed[prefix + 'Score'] = { name: 'Benchmark score' + suffix, unit: '%', better: 'higher' };
        for (const [key, name, unit, pick] of seedMeasures) {
          const v = pick(run);
          if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) continue;
          metrics[prefix + key] = v;
          bySeed[prefix + key] = { name: name + suffix, unit, ...(unit === 'usd' ? { better: 'lower' as const } : {}) };
        }
      }

      const model = rawModel.includes('/') ? rawModel.slice(rawModel.indexOf('/') + 1) : rawModel;
      out.push({
        model,
        score: round(average, 2),
        low,
        high,
        trials: scored.length,
        harness: scaffolds.join(' / ') || undefined,
        setting: reasoning.length ? `${reasoning.join(' / ')} reasoning` : undefined,
        date: latestDate,
        metrics,
      });
    }

    if (out.length < 5) throw new Error(`PreTrainBench returned only ${out.length} models`);
    this.stats = { ...summaryStats, ...bySeed };
    return out;
  },
};
export default board;
