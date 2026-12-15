// RealDataAgentBench: data science agent benchmark evaluating EDA, feature engineering, inference, and modeling.
// Reads the live results.json published on GitHub Pages, filtering to full-coverage models (>=80% of tasks).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://patibandlavenkatamanideep.github.io/RealDataAgentBench/';
const FEED = 'https://patibandlavenkatamanideep.github.io/RealDataAgentBench/results.json';

interface ModelSummary {
  model: string;
  avg_dab_score: number;
  ci_lower?: number;
  ci_upper?: number;
  avg_cost_usd?: number;
  tasks_run: number;
  total_runs?: number;
  total_cost_usd?: number;
  dab_score_std?: number;
}

interface Payload {
  model_summary: ModelSummary[];
  runs?: TaskRow[];
}

interface TaskRow {
  model: string;
  task_id: string;
  title?: string;
  num_steps?: number;
  total_tokens?: number;
  n_runs?: number;
  run_at?: string;
}

const COVERAGE_THRESHOLD = 0.8;

const summaryStats: NonNullable<Leaderboard['stats']> = {
  tasksRun: { name: 'Tasks covered', unit: 'count', better: 'higher', note: 'Number of benchmark tasks evaluated for this model.' },
  totalCostUsd: { name: 'Total evaluation cost', unit: 'usd', better: 'lower' },
  totalRuns: { name: 'Total runs', unit: 'count', note: 'Total agent evaluation runs averaged into the score.' },
};

const board: Leaderboard = {
  benchmark: 'realdataagentbench',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly under the MIT license in PatibandlaVenkataManideep/RealDataAgentBench.',
  stats: summaryStats,
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    if (!Array.isArray(data.model_summary) || !data.model_summary.length) {
      throw new Error('RealDataAgentBench model_summary missing');
    }
    const maxTasks = Math.max(...data.model_summary.map((s) => s.tasks_run || 0));
    const minTasks = Math.floor(maxTasks * COVERAGE_THRESHOLD);

    // A runs entry describes one model/task pair, sometimes across several repetitions. There is no
    // published model-wide token or step average. Preserve the source's task labels and denominators.
    const taskRows = new Map<string, Map<string, TaskRow>>();
    const stats: NonNullable<Leaderboard['stats']> = {};
    for (const task of data.runs ?? []) {
      if (!task.model || typeof task.task_id !== 'string' || !/^[a-z]+_\d+$/.test(task.task_id)) continue;
      const group = taskRows.get(task.model) ?? new Map<string, TaskRow>();
      if (group.has(task.task_id)) throw new Error('Duplicate RealDataAgentBench task: ' + task.task_id);
      group.set(task.task_id, task);
      taskRows.set(task.model, group);
    }
    const rows: LeaderboardRow[] = [];
    for (const s of data.model_summary) {
      if (!s.model || typeof s.avg_dab_score !== 'number' || !Number.isFinite(s.avg_dab_score)) continue;
      // Match the official site's 80% task coverage threshold so partial subsets are not ranked against full runs
      if (s.tasks_run < minTasks) continue;
      const metrics: Record<string, number> = { tasksRun: s.tasks_run };
      if (typeof s.total_runs === 'number' && s.total_runs > 0) metrics.totalRuns = s.total_runs;
      if (typeof s.total_cost_usd === 'number' && Number.isFinite(s.total_cost_usd) && s.total_cost_usd >= 0) metrics.totalCostUsd = s.total_cost_usd;
      if (typeof s.dab_score_std === 'number' && Number.isFinite(s.dab_score_std) && s.dab_score_std >= 0) metrics.std = s.dab_score_std;
      const group = taskRows.get(s.model);
      if (group && group.size !== s.tasks_run) throw new Error('Incomplete RealDataAgentBench tasks for ' + s.model);
      const runDays: string[] = [];
      for (const task of group?.values() ?? []) {
        const stamp = task.run_at;
        if (typeof stamp === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(stamp) &&
            Number.isFinite(Date.parse(stamp)) && new Date(stamp).toISOString().startsWith(stamp.slice(0, 10))) {
          runDays.push(stamp.slice(0, 10));
        }
        for (const [field, suffix, label, unit] of [
          ['num_steps', 'Steps', 'steps', 'count'],
          ['total_tokens', 'Tokens', 'total tokens', 'tokens'],
          ['n_runs', 'Runs', 'runs', 'count'],
        ] as const) {
          const value = task[field];
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) continue;
          const key = task.task_id + suffix;
          metrics[key] = value;
          const title = task.title?.replace(/\s+[—–]\s+|;/g, ', ');
          stats[key] = { name: task.task_id + ' ' + label, unit, note: title || undefined };
        }
      }
      const hasPinned = /20\d{6}|20\d\d-\d\d-\d\d/.test(s.model);
      rows.push({
        model: guardFrontierSnapshot(s.model, hasPinned),
        score: s.avg_dab_score,
        // The site labels generated_at as the page update. Use the last recorded task day instead.
        date: runDays.length && runDays.length === s.tasks_run ? runDays.sort().at(-1) : undefined,
        low: typeof s.ci_lower === 'number' ? s.ci_lower : undefined,
        high: typeof s.ci_upper === 'number' ? s.ci_upper : undefined,
        cost: typeof s.avg_cost_usd === 'number' && s.avg_cost_usd > 0 ? s.avg_cost_usd : undefined,
        metrics,
      });
    }
    this.stats = { ...summaryStats, ...stats };
    return checkedRows(rows, 5, 'RealDataAgentBench');
  },
};

export default board;
