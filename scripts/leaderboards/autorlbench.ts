// AutoRLBench publishes Issue v2 scores and the held-out aggregates together.
// The site's public trajectories do not include every graded task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt } from '../lib/html.ts';

const feed = 'https://raw.githubusercontent.com/Thinking-Space/AutoRLBench/main/page/results-data.js';
type Entry = {
  model: string; agent: string; issue_pass: number; issue_tasks: number;
  solution_pass: number; solution_tasks: number; issue: number; solution: number; overall: number;
};
type Results = {
  metadata: {
    judge_model: string; heuristic: boolean;
    date: string; protocol: string; score_metric: string; issue_tasks: number; solution_tasks: number;
    issue_results: number; solution_results: number; eligible_issue_pass: number; solution_pass: number;
  };
  leaderboard: Entry[];
};
const percent = (ratio: number) => Number((100 * ratio).toFixed(1));

const board: Leaderboard = {
  benchmark: 'autorlbench', harnesses: 'system',
  url: 'https://thinking-space.github.io/AutoRLBench/#leaderboard', feed,
  terms: 'Published in the AutoRLBench GitHub repository under Apache 2.0 with attribution to the authors.',
  headline: 'AutoRLBench reports the combined pass rate for strict Issue v2 and Solution tasks, including held-out tasks. The task counts exclude unavailable configurations.',
  headlineFromFeed: true,
  aliases: { HY4: 'tencent-hy4' },
  parts: {
    issue: { name: 'Issue diagnosis', group: 'Evaluation level' },
    solution: { name: 'Solution repair', group: 'Evaluation level' },
  },
  stats: {
    issueTasks: { name: 'Issue tasks', unit: 'count' },
    solutionTasks: { name: 'Solution tasks', unit: 'count' },
    issuePassed: { name: 'Issue tasks passed', unit: 'count', better: 'higher' },
    solutionPassed: { name: 'Solution tasks passed', unit: 'count', better: 'higher' },
  },
  async fetch() {
    return autoRLRows(await fetchText(feed));
  },
};
export default board;

export function autoRLRows(js: string): LeaderboardRow[] {
  const markers = [...js.matchAll(/^window\.AUTORLBENCH_RESULTS\s*=\s*(?=\{)/gm)];
  if (markers.length !== 1) throw new Error('Missing or duplicate AutoRLBench results');
  const { metadata: m, leaderboard } = jsonAt<Results>(js, markers[0].index! + markers[0][0].length);
  if (m.protocol !== 'autorlbench-issue-v2-strict-20261206' || m.score_metric !== 'strict_pass' ||
      m.judge_model !== 'gpt-5.6-terra' || m.heuristic !== false ||
      m.issue_tasks !== 53 || m.solution_tasks !== 20 || typeof m.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(m.date) ||
      m.date < '2026-12-18' || new Date(m.date).toISOString().slice(0, 10) !== m.date ||
      !Array.isArray(leaderboard) || leaderboard.length < 20)
    throw new Error('AutoRLBench protocol, date or coverage changed');
  const seen = new Set<string>();
  const rows = leaderboard.map(r => {
    const id = JSON.stringify([r.model, r.agent]);
    if (!r.model?.trim() || !r.agent?.trim() || r.model !== r.model.trim() || r.agent !== r.agent.trim() ||
        seen.has(id) || ![r.issue_tasks, r.solution_tasks, r.issue_pass, r.solution_pass].every(Number.isSafeInteger) ||
        r.issue_tasks < 52 || r.issue_tasks > m.issue_tasks || r.solution_tasks !== m.solution_tasks ||
        r.issue_pass < 0 || r.issue_pass > r.issue_tasks || r.solution_pass < 0 || r.solution_pass > r.solution_tasks ||
        r.issue !== r.issue_pass / r.issue_tasks || r.solution !== r.solution_pass / r.solution_tasks ||
        r.overall !== (r.issue_pass + r.solution_pass) / (r.issue_tasks + r.solution_tasks))
      throw new Error('Invalid AutoRLBench result for ' + r.model);
    seen.add(id);
    // The publisher formats the combined pass count to one decimal place.
    const overall = 100 * (r.issue_pass + r.solution_pass) / (r.issue_tasks + r.solution_tasks);
    return { model: r.model, harness: r.agent, score: Number(overall.toFixed(1)), metrics: {
      issue: percent(r.issue), solution: percent(r.solution), issueTasks: r.issue_tasks,
      solutionTasks: r.solution_tasks, issuePassed: r.issue_pass, solutionPassed: r.solution_pass,
    } };
  });
  const sum = (k: 'issue_tasks' | 'solution_tasks' | 'issue_pass' | 'solution_pass') =>
    leaderboard.reduce((n, r) => n + r[k], 0);
  if (sum('issue_tasks') !== m.issue_results || sum('solution_tasks') !== m.solution_results ||
      sum('issue_pass') !== m.eligible_issue_pass || sum('solution_pass') !== m.solution_pass)
    throw new Error('Inconsistent AutoRLBench totals');
  return rows;
}
