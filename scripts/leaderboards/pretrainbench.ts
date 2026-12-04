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
  score?: { test_bpb?: number; domains?: Record<string, number> };
}

interface BenchV3 {
  models: Record<string, { combined?: [number, number] }>;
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

const board: Leaderboard = {
  benchmark: 'pretrainbench',
  url: 'https://pretrainbench.org/',
  feed: BENCH_FEED,
  terms: 'PreTrainBench publishes its run and benchmark JSON feeds publicly on pretrainbench.org and GitHub. Results are credited to PreTrainBench.',
  stats: {
    testBpb: { name: 'Test BPB (standard mix)', unit: 'score', better: 'lower' },
    testBpbUnweighted: { name: 'Test BPB (unweighted)', unit: 'score', better: 'lower' },
    bestScore: { name: 'Best seed score', unit: '%', better: 'higher' },
    bestTestBpb: { name: 'Best seed test BPB', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const [runs, bench] = await Promise.all([
      fetchJson<Run[]>(RUNS_FEED),
      fetchJson<BenchV3>(BENCH_FEED),
    ]);
    const standard = runs.filter((r) => !r.ablation && r.agent?.model && !LINK_ONLY_AGENTS.has(r.agent.model));
    const grouped = new Map<string, Run[]>();
    for (const r of standard) {
      const m = r.agent!.model!;
      const list = grouped.get(m) ?? [];
      list.push(r);
      grouped.set(m, list);
    }

    const out: LeaderboardRow[] = [];
    for (const [rawModel, group] of grouped) {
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
      if (bpbs.length) {
        metrics.testBpb = round(mean(bpbs), 4);
        metrics.bestTestBpb = round(Math.min(...bpbs), 4);
      }
      if (rawBpbs.length) {
        metrics.testBpbUnweighted = round(mean(rawBpbs), 4);
      }

      const model = rawModel.includes('/') ? rawModel.slice(rawModel.indexOf('/') + 1) : rawModel;
      out.push({
        model,
        score: round(mean(scores), 2),
        trials: scored.length,
        harness: scaffolds.join(' / ') || undefined,
        setting: reasoning.length ? `${reasoning.join(' / ')} reasoning` : undefined,
        date: latestDate,
        metrics,
      });
    }

    if (out.length < 5) throw new Error(`PreTrainBench returned only ${out.length} models`);
    return out;
  },
};
export default board;
