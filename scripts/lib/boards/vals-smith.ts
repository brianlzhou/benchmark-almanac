// Vals Smith (vals.ai/vals-smith) builds a coding benchmark from one GitHub repository's merged pull requests: agents
// make each change, and hidden tests check it and test for regressions. Each repository's page renders client-side
// from the public Vals Smith API (valsmith.vals.ai/v1/benchmarks/...): v3 and modular-v1 datasets publish full
// per-task views (score, tests passed, cost, tokens, duration, and task-type parts), while legacy v1/v2/static
// datasets publish succeeded model_runs with final_score and task_count.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';

const API = 'https://valsmith.vals.ai/v1/benchmarks';
const HARNESSES: Record<string, string> = {
  mini_sweagent_no_internet: 'Mini-SWE-agent',
  pi_agent_no_internet: 'Pi',
  codex_no_internet: 'Codex',
  claude_code_no_internet: 'Claude Code',
  factory_no_internet: 'Factory',
  opencode_no_internet: 'OpenCode',
  devin_no_internet: 'Devin',
};

const VALS_ALIASES: Record<string, string> = {
  'fireworks/deepseek-v4-flash': 'deepseek-v4-flash-0731',
  'fireworks/deepseek-v4-flash-0731': 'deepseek-v4-flash-0731',
  'fireworks/llama4-maverick-instruct-basic': 'llama-4-maverick',
  'fireworks/nemotron-lightning-3p5-30b-a3b': 'nemotron-3-5-lightning-30b-a3b',
  'google/barium-bb': 'gemini-4-argon',
  'google/carbon-internal': 'gemini-4-carbon',
  'google/cobalt-c-high-1p00': 'gemini-4-neon',
};

interface ValsDataset {
  id: string;
  status: string;
  task_count?: number | null;
  target_tasks?: number | null;
  pipeline_version?: string | null;
}

interface ValsModelRun {
  id: string;
  model: string;
  harness?: string | null;
  agent_kwargs?: Record<string, unknown> | null;
  status: string;
  final_score: number | null;
  dataset_id: string;
}

interface ValsDetail {
  repository: { id: string; normalized_url?: string };
  datasets: ValsDataset[];
  model_runs: ValsModelRun[];
}

interface ValsTask {
  task_id?: string;
  dataset_id?: string;
  resolved?: boolean | null;
  score?: number | null;
  cost?: number | null;
  latency?: number | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
  reasoning_tokens?: number | null;
  cache_read_tokens?: number | null;
  cache_write_tokens?: number | null;
}

interface ValsViewRun {
  run_id?: string;
  model: string;
  harness?: string | null;
  agent_kwargs?: Record<string, unknown> | null;
  tasks?: ValsTask[];
}

interface ValsView {
  runs?: ValsViewRun[];
}

interface ValsCompositeView extends ValsView {
  components?: { dataset_id: string; label: string; task_count?: number; weight?: number }[];
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const typeKey = (h: string) => h.toLowerCase().replace(/\s+(\w)/g, (_, ch: string) => ch.toUpperCase());
const round2 = (n: number) => Math.round(n * 100) / 100;

function harnessName(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return HARNESSES[raw] ?? raw;
}

function modelAndSetting(rawModel: string, agentKwargs?: Record<string, unknown> | null): { model: string; setting?: string } {
  const effort = typeof agentKwargs?.reasoning_effort === 'string' && agentKwargs.reasoning_effort ? agentKwargs.reasoning_effort : undefined;
  if (rawModel === 'anthropic/claude-haiku-4-5-20251001') {
    return { model: rawModel, setting: effort ?? 'nonthinking' };
  }
  if (rawModel === 'anthropic/claude-haiku-4-5-20251001-thinking') {
    return { model: 'anthropic/claude-haiku-4-5-20251001', setting: effort ?? 'thinking' };
  }
  if (rawModel === 'fireworks/deepseek-v3p2') {
    return { model: 'deepseek-v3.2', setting: effort ?? 'nonthinking' };
  }
  if (rawModel === 'fireworks/deepseek-v3p2-thinking') {
    return { model: 'deepseek-v3.2', setting: effort ?? 'thinking' };
  }
  let clean = rawModel.replace(/\(Extra High\)$/i, '(xhigh)');
  if (clean.startsWith('fireworks/') && !(clean in VALS_ALIASES)) {
    clean = clean.replace(/(\d)p(\d)/g, '$1.$2');
  }
  const alreadyHasEffort = /-(xhigh|high|medium|low|minimal|max|non-reasoning|nonthinking|thinking)$|\((xhigh|high|medium|low|minimal|max|non-reasoning|nonthinking|thinking)\)$/i.test(clean);
  return { model: clean, setting: !alreadyHasEffort && effort ? effort : undefined };
}

function mean(nums: number[]): number | undefined {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : undefined;
}

function taskTokens(t: ValsTask): number | null {
  const fields = [t.input_tokens, t.output_tokens, t.reasoning_tokens, t.cache_read_tokens, t.cache_write_tokens].filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );
  if (!fields.length) return null;
  const sum = fields.reduce((a, b) => a + b, 0);
  return sum > 0 ? sum : null;
}

function taskMetricsAndCost(tasks: ValsTask[]): { cost?: number; totalTokens?: number; minutes?: number } {
  const costs = tasks.map((t) => t.cost).filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const lats = tasks.map((t) => t.latency).filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const toks = tasks.map(taskTokens).filter((v): v is number => v !== null);
  const avgCost = mean(costs);
  const avgLat = mean(lats);
  const avgTok = mean(toks);
  return {
    ...(avgCost !== undefined ? { cost: avgCost } : {}),
    ...(avgTok !== undefined ? { totalTokens: Math.round(avgTok) } : {}),
    ...(avgLat !== undefined ? { minutes: round2(avgLat / 60) } : {}),
  };
}

/**
 * Fetches JSON from valsmith.vals.ai. Returns null on 404 when allow404 is true; retries transient 5xx / network
 * errors with backoff because valsmith.vals.ai checks GitHub repository visibility on /github/{owner}/{repo}.
 */
async function fetchValsJson<T>(url: string, allow404 = false): Promise<T | null> {
  for (let attempt = 1; ; attempt++) {
    try {
      const text = await fetchText(url, { headers: { accept: 'application/json' } });
      return JSON.parse(text) as T;
    } catch (e) {
      const msg = (e as Error).message ?? '';
      if (allow404 && /^404\b/.test(msg)) return null;
      if (attempt >= 4) throw e;
      await wait(3000 * attempt);
    }
  }
}

export function valsSmithBoard(benchmark: string, repo: string, tokensAvailable = true, passedAvailable = true): Leaderboard {
  const [owner, name] = repo.split('/');
  const url = `https://www.vals.ai/vals-smith/${repo}`;
  const detailUrl = `${API}/github/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const board: Leaderboard = {
    benchmark,
    stats: {
      ...(passedAvailable ? { passed: { name: 'Tests passed', unit: 'count' } } : {}),
      ...(tokensAvailable ? { totalTokens: { name: 'Total tokens', unit: 'tokens' } } : {}),
      minutes: { name: 'Duration', unit: 'minutes', better: 'lower' },
    },
    url,
    feed: detailUrl,
    host: 'Vals AI',
    aliases: VALS_ALIASES,
    terms: 'Vals AI publishes Vals Smith results on its public benchmark pages, credited to Vals AI. https://www.vals.ai/vals-smith',
    async fetch(): Promise<LeaderboardRow[]> {
      const detail = await fetchValsJson<ValsDetail>(detailUrl);
      if (!detail?.repository?.id) throw new Error(`Vals Smith detail missing for ${repo}`);

      const readyDatasets = (detail.datasets ?? []).filter((d) => d.status === 'ready');
      const datasets = readyDatasets.length ? readyDatasets : (detail.datasets ?? []);

      // 1. Multi-dataset modular benchmarks (e.g. pingdotgg/t3code): read composite-view with task-type parts.
      if (datasets.length > 1) {
        const comp = await fetchValsJson<ValsCompositeView>(`${API}/repositories/${encodeURIComponent(detail.repository.id)}/composite-view`, true);
        if (comp?.runs?.length && comp.components?.length) {
          board.parts = Object.fromEntries(comp.components.map((c) => [typeKey(c.label), { name: c.label, group: 'Task type' }]));
          const rows: LeaderboardRow[] = [];
          for (const run of comp.runs) {
            const tasks = run.tasks ?? [];
            if (!run.model || !tasks.length) continue;
            const byDs = new Map<string, ValsTask[]>();
            for (const t of tasks) {
              if (!t.dataset_id) continue;
              const list = byDs.get(t.dataset_id);
              if (list) list.push(t);
              else byDs.set(t.dataset_id, [t]);
            }
            const metrics: Record<string, number> = {};
            let weightedSum = 0;
            let weightTotal = 0;
            for (const c of comp.components) {
              const ts = byDs.get(c.dataset_id) ?? [];
              const scores = ts
                .map((t) => (typeof t.score === 'number' && Number.isFinite(t.score) ? t.score : typeof t.resolved === 'boolean' ? (t.resolved ? 1 : 0) : null))
                .filter((v): v is number => v !== null);
              if (!scores.length) continue;
              const pct = round2((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
              metrics[typeKey(c.label)] = pct;
              const w = typeof c.weight === 'number' && c.weight > 0 ? c.weight : 1;
              weightedSum += pct * w;
              weightTotal += w;
            }
            if (!weightTotal) continue;
            const extra = taskMetricsAndCost(tasks);
            if (extra.totalTokens !== undefined) metrics.totalTokens = extra.totalTokens;
            if (extra.minutes !== undefined) metrics.minutes = extra.minutes;
            const { model, setting } = modelAndSetting(run.model, run.agent_kwargs);
            rows.push({
              model,
              ...(setting ? { setting } : {}),
              harness: harnessName(run.harness),
              score: round2(weightedSum / weightTotal),
              ...(extra.cost !== undefined ? { cost: extra.cost } : {}),
              metrics,
            });
          }
          if (rows.length >= 2) return rows;
        }
      }

      // Pick the dataset with the most succeeded runs (falling back to the last ready dataset).
      const succeeded = (detail.model_runs ?? []).filter((r) => r.status === 'succeeded' && typeof r.final_score === 'number' && Number.isFinite(r.final_score));
      const runCounts = new Map<string, number>();
      for (const r of succeeded) runCounts.set(r.dataset_id, (runCounts.get(r.dataset_id) ?? 0) + 1);
      const activeDs =
        [...datasets].sort((a, b) => (runCounts.get(b.id) ?? 0) - (runCounts.get(a.id) ?? 0))[0] ??
        datasets[0];
      if (!activeDs) throw new Error(`Vals Smith dataset missing for ${repo}`);

      // 2. Single-dataset v3 benchmarks: read /datasets/{id}/view for full passed, cost, tokens, and duration.
      const view = await fetchValsJson<ValsView>(`${API}/datasets/${encodeURIComponent(activeDs.id)}/view`, true);
      if (view?.runs?.length) {
        const rows: LeaderboardRow[] = [];
        for (const run of view.runs) {
          const tasks = run.tasks ?? [];
          if (!run.model || !tasks.length) continue;
          const hasResolved = tasks.some((t) => typeof t.resolved === 'boolean');
          const passed = hasResolved ? tasks.filter((t) => t.resolved === true).length : undefined;
          const taskScores = tasks
            .map((t) => (typeof t.score === 'number' && Number.isFinite(t.score) ? t.score : typeof t.resolved === 'boolean' ? (t.resolved ? 1 : 0) : null))
            .filter((v): v is number => v !== null);
          const score =
            passed !== undefined
              ? round2((passed / tasks.length) * 100)
              : taskScores.length
                ? round2((taskScores.reduce((a, b) => a + b, 0) / taskScores.length) * 100)
                : NaN;
          if (!Number.isFinite(score)) continue;
          const extra = taskMetricsAndCost(tasks);
          const metrics: Record<string, number> = {};
          if (passed !== undefined && passedAvailable) metrics.passed = passed;
          if (extra.totalTokens !== undefined) {
            if (!board.stats?.totalTokens) board.stats = { ...(board.stats ?? {}), totalTokens: { name: 'Total tokens', unit: 'tokens' } };
            metrics.totalTokens = extra.totalTokens;
          }
          if (extra.minutes !== undefined) metrics.minutes = extra.minutes;
          const { model, setting } = modelAndSetting(run.model, run.agent_kwargs);
          rows.push({
            model,
            ...(setting ? { setting } : {}),
            harness: harnessName(run.harness),
            score,
            ...(extra.cost !== undefined ? { cost: extra.cost } : {}),
            ...(Object.keys(metrics).length ? { metrics } : {}),
          });
        }
        if (rows.length >= 2) return rows;
      }

      // 3. Legacy v1/v2/static datasets where /view returns 404: read succeeded model_runs (score + passed).
      const runs = succeeded.filter((r) => r.dataset_id === activeDs.id);
      const taskCount = activeDs.task_count ?? activeDs.target_tasks ?? 0;
      const rows: LeaderboardRow[] = [];
      for (const r of runs) {
        if (!r.model || r.final_score === null || !Number.isFinite(r.final_score)) continue;
        const pct = r.final_score <= 1 ? round2(r.final_score * 100) : round2(r.final_score);
        const { model, setting } = modelAndSetting(r.model, r.agent_kwargs);
        const metrics: Record<string, number> = {};
        if (passedAvailable && taskCount > 0) metrics.passed = Math.round((pct / 100) * taskCount);
        rows.push({
          model,
          ...(setting ? { setting } : {}),
          harness: harnessName(r.harness),
          score: pct,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      if (rows.length < 2) throw new Error(`Vals Smith ${repo}: read ${rows.length} systems`);
      return rows;
    },
  };
  return board;
}
