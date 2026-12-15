// RAMP: runtime benchmark assessing autonomous coding agents on multi-stage compiler engineering workflows.
// Reads the live leaderboard JSON powering ramp.nexa-lang.com/leaderboard.html (default Semi-Guided workload).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://ramp.nexa-lang.com/leaderboard.html';
const FEED = 'https://ramp.nexa-lang.com/assets/data/leaderboard-basic.json';

interface Entry {
  model: string;
  workload?: string;
  task0?: number;
  task1?: number;
  task2?: number;
  task3?: number;
  task4?: number;
  task5?: number;
  mean_reward?: number;
  pipeline_score?: number;
  resurrections?: number;
  elapsed?: number;
  elapsed_seconds?: number;
  run_llm_cost_usd?: number;
  cost?: number;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const board: Leaderboard = {
  benchmark: 'ramp-runtime-agents',
  url: PAGE,
  feed: FEED,
  costPer: 'run',
  headline: 'Pipeline score (PL) on the default Semi-Guided progressive compiler workload across all six stages.',
  terms: 'Published publicly on ramp.nexa-lang.com with no robots.txt restrictions.',
  parts: {
    task0: { name: 'Stage 0 (Setup)', group: 'Stage', unit: 'score' },
    task1: { name: 'Stage 1 (Lexer)', group: 'Stage', unit: 'score' },
    task2: { name: 'Stage 2 (Parser)', group: 'Stage', unit: 'score' },
    task3: { name: 'Stage 3 (IR Gen)', group: 'Stage', unit: 'score' },
    task4: { name: 'Stage 4 (LLVM Pass)', group: 'Stage', unit: 'score' },
    task5: { name: 'Stage 5 (RV64 Codegen)', group: 'Stage', unit: 'score' },
  },
  stats: {
    meanReward: { name: 'Mean Reward', unit: 'score', better: 'higher', note: 'Average reward across the six compiler stages.' },
    resurrections: { name: 'Resurrections', unit: 'count', better: 'lower', note: 'Number of stage recoveries required during the run.' },
    elapsed: { name: 'Elapsed time', unit: 'seconds', better: 'lower', note: 'Total wall-clock runtime across the six stages.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const items = await fetchJson<Entry[]>(FEED);
    if (!Array.isArray(items)) throw new Error('RAMP leaderboard JSON array missing');

    const rows: LeaderboardRow[] = [];
    for (const r of items) {
      if (r.workload !== 'Semi-Guided') continue;
      if (!r.model || !isNum(r.pipeline_score)) continue;

      const metrics: Record<string, number> = {};
      for (const k of ['task0', 'task1', 'task2', 'task3', 'task4', 'task5'] as const) {
        if (isNum(r[k])) metrics[k] = r[k];
      }
      if (isNum(r.mean_reward)) metrics.meanReward = r.mean_reward;
      if (isNum(r.resurrections)) metrics.resurrections = r.resurrections;
      const elapsed = isNum(r.elapsed_seconds) ? r.elapsed_seconds : isNum(r.elapsed) ? r.elapsed : undefined;
      if (elapsed !== undefined && elapsed > 0) metrics.elapsed = elapsed;
      const cost = isNum(r.run_llm_cost_usd) && r.run_llm_cost_usd > 0
        ? r.run_llm_cost_usd
        : isNum(r.cost) && r.cost > 0
          ? r.cost
          : undefined;

      rows.push({
        model: guardFrontierSnapshot(r.model),
        score: r.pipeline_score,
        cost,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 10, 'RAMP');
  },
};

export default board;
