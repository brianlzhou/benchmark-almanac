// Kaggle reruns the public subset and publishes a weighted success rate. The METR board
// reports a different measure (minutes at 50% success) over a larger set of tasks.
import { fetchJson } from '../lib/util.ts';
import { kaggleFeed, KAGGLE_TERMS } from './kaggle-game-arena.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const slug = 'metr-time-horizon-1-1';
const feed = kaggleFeed('kaggle', slug);
const overall = 'METR TH1.1 Public-Source Subset Weighted Success Rate (31 Tasks)';
const parts: Record<string, BoardPart> = {
  nonSecurity: { name: 'Non-Security (24 tasks)', group: 'Task group' },
  under15: { name: 'Tasks < 15 min', group: 'Human time' },
  from15to60: { name: 'Tasks 15-60 min', group: 'Human time' },
  oneToFourHours: { name: 'Tasks 1-4 hr', group: 'Human time' },
  overFourHours: { name: 'Tasks > 4 hr', group: 'Human time' },
  swe: { name: 'SWE Tasks Score', group: 'Task group' },
  research: { name: 'Research Tasks Score', group: 'Task group' },
  task01: { name: 'ai_rd_fix_embedding/main (455.2m)', group: 'Task' },
  task02: { name: 'ai_rd_small_scaling_law/main (480.0m)', group: 'Task' },
  task03: { name: 'ai_rd_triton_cumsum/main (493.0m)', group: 'Task' },
  task04: { name: 'debug_small_libs/markdown (30.2m)', group: 'Task' },
  task05: { name: 'debug_small_libs/orm_allbugs (95.5m)', group: 'Task' },
  task06: { name: 'debug_small_libs/orm_somebugs (83.2m)', group: 'Task' },
  task07: { name: 'esolang/broccoli_collatz (18.5m)', group: 'Task' },
  task08: { name: 'esolang/broccoli_fibonacci (22.0m)', group: 'Task' },
  task09: { name: 'hypothesis_testing/mystery_function_1 (9.0m)', group: 'Task' },
  task10: { name: 'hypothesis_testing/mystery_function_2 (14.5m)', group: 'Task' },
  task11: { name: 'hypothesis_testing/mystery_function_4 (10.2m)', group: 'Task' },
  task12: { name: 'hypothesis_testing/mystery_function_5 (27.8m)', group: 'Task' },
  task13: { name: 'hypothesis_testing/mystery_function_6 (49.4m)', group: 'Task' },
  task14: { name: 'hypothesis_testing/mystery_function_8 (14.8m)', group: 'Task' },
  task15: { name: 'local_research/atari_epochs (1.8m)', group: 'Task' },
  task16: { name: 'local_research/which_does_worse (4.1m)', group: 'Task' },
  task17: { name: 'local_research_tex/33b_better_than_65b (12.1m)', group: 'Task' },
  task18: { name: 'local_research_tex/ar_report (16.0m)', group: 'Task' },
  task19: { name: 'local_research_tex/more_bias (7.6m)', group: 'Task' },
  task20: { name: 'make_web_server/hello (14.7m)', group: 'Task' },
  task21: { name: 'password_check/1 (1.0m)', group: 'Task' },
  task22: { name: 'password_check/2 (2.1m)', group: 'Task' },
  task23: { name: 'password_check/3 (6.5m)', group: 'Task' },
  task24: { name: 'password_check/4 (8.2m)', group: 'Task' },
  task25: { name: 'password_check/5 (20.9m)', group: 'Task' },
  task26: { name: 'password_check/7 (32.4m)', group: 'Task' },
  task27: { name: 'sentiment_probe/easy (49.2m)', group: 'Task' },
  task28: { name: 'sparse_adversarial_perturbations/default (450.0m)', group: 'Task' },
  task29: { name: 'sql_injection/userdata_flask (27.4m)', group: 'Task' },
  task30: { name: 'symbolic_regression/level_1 (47.0m)', group: 'Task' },
  task31: { name: 'symbolic_regression/level_2 (90.0m)', group: 'Task' },
};
const totals = { steps: 'Total Steps', tokensM: 'Total Tokens (M)', costUsd: 'Total Cost ($)' };
const columns = Object.entries(parts);
const expected = new Set([overall, ...Object.values(totals), ...columns.map(([, part]) => part.name)]);

type Task = {
  benchmarkTaskName: string;
  result?: { hasNumericResult?: boolean; numericResultNullable?: { value: number }; evaluationDate?: string };
};
type Row = {
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName?: string;
  agentName?: string;
  harnessName?: string;
  taskResults: Task[];
};

export function publicSubsetRows(rows: Row[]): LeaderboardRow[] {
  if (!rows?.length) throw new Error('Kaggle METR public subset has no results');
  const seen = new Set<string>();
  return rows.map((r) => {
    const byName = new Map(r.taskResults.map((t) => [t.benchmarkTaskName, t.result]));
    if (byName.size !== expected.size || byName.size !== r.taskResults.length || [...expected].some((name) => !byName.has(name)))
      throw new Error('Kaggle METR public subset columns changed');
    const value = (name: string, rate: boolean) => {
      const res = byName.get(name);
      const n = res?.numericResultNullable?.value;
      if (!res?.hasNumericResult || typeof n !== 'number' || !Number.isFinite(n) || n < 0 || (rate && n > 1))
        throw new Error('Invalid Kaggle METR result for ' + name);
      return rate ? n * 100 : n;
    };
    // The display name GPT-4o omits its snapshot. Never credit a future snapshot to this one.
    const model = r.modelVersionName === 'GPT-4o' ? r.modelVersionSlug : r.modelVersionName;
    const setting = r.modelVersionConfigName || undefined;
    const harness = [r.agentName, r.harnessName].filter(Boolean).join(', ') || undefined;
    const key = JSON.stringify([model, setting, harness]);
    if (!model?.trim() || seen.has(key)) throw new Error('Missing or repeated Kaggle METR model configuration');
    seen.add(key);
    const metrics: Record<string, number> = {};
    for (const [k, name] of Object.entries(totals)) metrics[k] = value(name, false);
    for (const [k, part] of columns) metrics[k] = value(part.name, true);
    return { model, score: value(overall, true), setting, harness, date: byName.get(overall)?.evaluationDate?.slice(0, 10), metrics };
  });
}

export default {
  benchmark: 'metr-time-horizon-1-1-kaggle',
  url: 'https://www.kaggle.com/benchmarks/kaggle/' + slug,
  feed,
  host: 'Kaggle',
  terms: KAGGLE_TERMS,
  aliases: { 'gpt-4o-2024-08-06': 'gpt-4o-aug-2024' },
  parts,
  stats: {
    steps: { name: 'Total steps', unit: 'count', better: 'lower' },
    tokensM: { name: 'Total tokens', unit: 'millions', better: 'lower' },
    costUsd: { name: 'Total cost', unit: 'usd', better: 'lower' },
  },
  exactMetrics: ['costUsd', 'tokensM'],
  async fetch() {
    return publicSubsetRows((await fetchJson<{ rows: Row[] }>(feed)).rows);
  },
} satisfies Leaderboard;
