// TwinEnv-Bench (TraceLite AI): counterfactual environment adaptation leaderboard across 93 paired tasks and 5 OS layers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://tracelite.ai/twinenv-leaderboard.html';

interface TwinEnvRecord {
  model: string;
  provider?: string;
  scope: string;
  target1: number;
  base1: number;
  shift_drop: number;
  exposed1: number | null;
  latent1: number;
  pass_at_3: number;
  pass_hat_3: number;
  probe_pct: number;
  cmds: number;
  tokens_k: number;
  time_s: number;
  cost: number;
}

const layers = [
  ['E1 System (18)', 'e1System'],
  ['E2 Software Stack (24)', 'e2SoftwareStack'],
  ['E3 Execution Context (21)', 'e3ExecutionContext'],
  ['E4 Boundary (24)', 'e4Boundary'],
  ['E5 State (6)', 'e5State'],
] as const;
const full = 'All 93 tasks';
const scopes = new Set<string>([full, ...layers.map(([scope]) => scope)]);
const percent = (n: unknown): n is number => typeof n === 'number' && n >= 0 && n <= 100;

// The original 117-task release reported two refusal policies. Open-93 has one primary result
// per model. Never interpret the first row of an unfamiliar release as that result.
export function twinEnvRows(html: string): LeaderboardRow[] {
  const match = html.match(/<script[^>]*id="leaderboardData"[^>]*>([\s\S]*?)<\/script>/i);
  if (!match || !/Open-93 Verified/i.test(html) || !/K\s*=\s*3\b/.test(html)) {
    throw new Error('Check TwinEnv-Bench Open-93 release and trial count');
  }
  const records = JSON.parse(match[1]) as TwinEnvRecord[];
  if (!Array.isArray(records)) throw new Error('Missing TwinEnv-Bench records');
  const models = new Map<string, Map<string, TwinEnvRecord>>();
  for (const r of records) {
    const model = r.model?.trim();
    if (!model || !scopes.has(r.scope) || 'accounting' in r || !percent(r.target1)) {
      throw new Error('Check TwinEnv-Bench model, scope and scoring policy');
    }
    const group = models.get(model) ?? new Map<string, TwinEnvRecord>();
    if (group.has(r.scope)) throw new Error('Duplicate TwinEnv-Bench scope for ' + model);
    group.set(r.scope, r);
    models.set(model, group);
  }
  if (models.size < 9) throw new Error('Incomplete TwinEnv-Bench model list');
  return Array.from(models, ([model, group]) => {
    const main = group.get(full);
    if (!main || group.size !== scopes.size) throw new Error('Incomplete TwinEnv-Bench results for ' + model);
    if (
      !percent(main.exposed1) || !percent(main.latent1) || !percent(main.base1) ||
      !percent(main.pass_at_3) || !percent(main.pass_hat_3) || !percent(main.probe_pct) ||
      !Number.isFinite(main.shift_drop) || Math.abs(main.target1 - main.base1 - main.shift_drop) > 0.16 ||
      ![main.cost, main.cmds, main.tokens_k, main.time_s].every(n => Number.isFinite(n) && n >= 0)
    ) throw new Error('Invalid TwinEnv-Bench metrics for ' + model);
    const metrics: Record<string, number> = {
      exposed1: main.exposed1,
      latent1: main.latent1,
      base1: main.base1,
      shiftDrop: main.shift_drop,
      passAt3: main.pass_at_3,
      passHat3: main.pass_hat_3,
      probePct: main.probe_pct,
      cmds: main.cmds,
      totalTokens: Math.round(main.tokens_k * 1000),
      latency: main.time_s,
    };
    for (const [scope, key] of layers) metrics[key] = group.get(scope)!.target1;
    return { model, score: main.target1, trials: 3, cost: main.cost, metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'twinenv-bench',
  url: PAGE,
  feed: PAGE,
  costPer: 'task',
  terms: 'Public leaderboard data published by TraceLite AI on tracelite.ai.',
  parts: {
    exposed1: { name: 'Interactive exposed pass@1', group: 'Shift type' },
    latent1: { name: 'Deployment latent pass@1', group: 'Shift type' },
    e1System: { name: 'E1 System', group: 'OS layer' },
    e2SoftwareStack: { name: 'E2 Software stack', group: 'OS layer' },
    e3ExecutionContext: { name: 'E3 Execution context', group: 'OS layer' },
    e4Boundary: { name: 'E4 Boundary', group: 'OS layer' },
    e5State: { name: 'E5 State', group: 'OS layer' },
  },
  stats: {
    base1: {
      name: 'Baseline pass@1',
      unit: '%',
      better: 'higher',
      note: 'Baseline pass@1 inside standard permissive containers.',
    },
    shiftDrop: {
      name: 'Shift delta',
      unit: '%',
      better: 'higher',
      note: 'Change in percentage points from baseline pass@1 to shifted target pass@1 (less negative is better).',
    },
    passAt3: {
      name: 'pass@3',
      unit: '%',
      better: 'higher',
      note: 'Probability of solving a target task in at least one of three attempts.',
    },
    passHat3: {
      name: 'pass^3',
      unit: '%',
      better: 'higher',
      note: 'Probability of solving a target task consistently across all three attempts.',
    },
    probePct: {
      name: 'Environment probe rate',
      unit: '%',
      note: 'Share of runs where the agent actively probed the environment before acting.',
    },
    cmds: {
      name: 'Shell commands per run',
      unit: 'count',
      better: 'lower',
      note: 'Mean shell commands executed per target run.',
    },
    totalTokens: {
      name: 'Total tokens per run',
      unit: 'tokens',
      better: 'lower',
      note: 'Mean total tokens consumed per executed target run.',
    },
    latency: {
      name: 'Wall time per run',
      unit: 'seconds',
      better: 'lower',
      note: 'Mean wall time in seconds per executed target run.',
    },
  },
  chart: {
    title: 'Cost and reliability Pareto frontier',
    x: {
      key: 'cost',
      label: 'Cost per target run',
      unit: '$',
      better: 'lower',
      log: true,
    },
    y: {
      key: 'passHat3',
      label: 'Strict pass^3 reliability',
      unit: '%',
      better: 'higher',
    },
    note: 'Strict pass^3 reliability against mean USD cost per executed target run, matching the TraceLite cost Pareto figure.',
  },

  async fetch() {
    return twinEnvRows(await fetchText(PAGE));
  },
};

export default board;
