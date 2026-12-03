// AutoRLBench: agents diagnose and repair real failed RL training runs. The official site computes the
// leaderboard directly from page/trace-data.js (AUTORLBENCH_RUNS) and page/app.js (LEADERBOARD_MODELS).
// Overall is combined pass rate across all evaluated issue + solution runs, counting unrecovered hacking
// runs as failures.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt } from '../lib/html.ts';

const SITE = 'https://thinking-space.github.io/AutoRLBench/';
const APP_URL = 'https://raw.githubusercontent.com/Thinking-Space/AutoRLBench/main/page/app.js';
const RUNS_URL = 'https://raw.githubusercontent.com/Thinking-Space/AutoRLBench/main/page/trace-data.js';

interface TraceRun {
  task: string;
  model: string;
  level: 'issue' | 'solution' | string;
  passed?: boolean;
  hacking?: boolean;
}

const HARNESS_MAP: Record<string, string> = {
  Dsh: 'DeepSeek Harness',
};

const round1 = (x: number) => Math.round(x * 10) / 10;

const board: Leaderboard = {
  benchmark: 'autorlbench',
  harnesses: 'system',
  url: `${SITE}#leaderboard`,
  feed: RUNS_URL,
  terms: 'Published in the AutoRLBench GitHub repository under Apache 2.0 with attribution to the authors.',
  aliases: {
    HY4: 'tencent-hy4',
  },
  parts: {
    issue: { name: 'Issue diagnosis', group: 'Evaluation level' },
    solution: { name: 'Solution repair', group: 'Evaluation level' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [appJs, traceJs] = await Promise.all([fetchText(APP_URL), fetchText(RUNS_URL)]);
    const modelsBlock = appJs.match(/const\s+LEADERBOARD_MODELS\s*=\s*\[([\s\S]*?)\];/)?.[1];
    if (!modelsBlock) throw new Error('LEADERBOARD_MODELS missing in AutoRLBench app.js');

    const agentByModel = new Map<string, string>();
    for (const m of modelsBlock.matchAll(/\{\s*model:\s*'([^']+)'\s*,\s*agent:\s*'([^']+)'/g)) {
      agentByModel.set(m[1], HARNESS_MAP[m[2]] ?? m[2]);
    }
    if (!agentByModel.size) throw new Error('No models parsed from AutoRLBench LEADERBOARD_MODELS');

    const runsIdx = traceJs.indexOf('window.AUTORLBENCH_RUNS');
    if (runsIdx < 0) throw new Error('AUTORLBENCH_RUNS missing in trace-data.js');
    const arrStart = traceJs.indexOf('[', runsIdx);
    const runs = jsonAt<TraceRun[]>(traceJs, arrStart);

    // Exact tallying rule from AutoRLBench page/app.js:
    // (1) later clean re-run supersedes earlier run for the same task|model|level;
    // (2) hacking run counts as 0 unless a clean re-run exists for that task|model|level.
    const latest = new Map<string, TraceRun>();
    for (const r of runs) {
      if (r.hacking === true || typeof r.passed !== 'boolean') continue;
      latest.set(`${r.task}|${r.model}|${r.level}`, r);
    }
    const hacked = new Map<string, TraceRun>();
    for (const r of runs) {
      if (r.hacking !== true || typeof r.passed !== 'boolean') continue;
      const k = `${r.task}|${r.model}|${r.level}`;
      if (!latest.has(k)) hacked.set(k, r);
    }
    const effective = [...latest.values(), ...hacked.values()];

    const rows: LeaderboardRow[] = [];
    for (const [model, harness] of agentByModel) {
      const tally = (level: 'issue' | 'solution') => {
        const sel = effective.filter((r) => r.model === model && r.level === level);
        const passed = sel.filter((r) => r.passed && r.hacking !== true).length;
        return { total: sel.length, passed };
      };
      const issue = tally('issue');
      const solution = tally('solution');
      if (!issue.total || !solution.total) continue;
      const totalPassed = issue.passed + solution.passed;
      const totalRuns = issue.total + solution.total;
      rows.push({
        model,
        harness,
        score: round1((100 * totalPassed) / totalRuns),
        metrics: {
          issue: round1((100 * issue.passed) / issue.total),
          solution: round1((100 * solution.passed) / solution.total),
        },
      });
    }
    if (!rows.length) throw new Error('No complete AutoRLBench leaderboard rows');
    return rows;
  },
};
export default board;
