// ProgramBench (200 tasks). programbench.com is a static Netlify page: its leaderboard table ranks runs by
// Resolved (fully solved instances, the score) and lists Almost (95% of tests passed) and Cost (average
// USD per task); rows past 30 sit in the same HTML behind "Load more". The Pareto chart's script holds
// the same runs as a results array with calls and tokens per task. The tokens there are read as output
// tokens: runs with hundreds of calls list only hundreds of thousands, far below their input. "TBA" costs stay empty.
// The results array also gives each run's date, calls (`turns`) and score, the chart's "% Test Passed (Unofficial
// Metric)" (`testsPassed`, a percent); the table's Almost column (≥ 95% of tests passed) is kept as `almost`.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { kaggleSource } from '../lib/boards/kaggle.ts';

const PAGE = 'https://programbench.com/';

// Kaggle publishes three boards, each with a differently sorted (Overall) row
// per run. The per-task rows verify coverage only. Never average them.
const resolved = kaggleSource('kaggle', 'program-benchmark-resolved');
const almost = kaggleSource('kaggle', 'program-benchmark-almost');
const passed = kaggleSource('kaggle', 'program-benchmark-score');
type Value = { value?: number; hasConfidenceInterval?: boolean; hasUnevenConfidenceInterval?: boolean; hasStandardDeviation?: boolean };
type Task = { benchmarkTaskName: string; result: {
  hasNumericResult: boolean; evaluationDate: string; numericResult?: Value; numericResultNullable?: Value;
} };
type Run = {
  modelVersionName: string; modelVersionSlug: string; modelVersionConfigName: string; modelVersionConfigSlug: string;
  agentName: string; agentSlug: string; harnessName: string; harnessSlug: string; candidateClass: string; taskResults: Task[];
};

function requireField(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review ProgramBench ' + field);
}

function kaggleRuns(payload: unknown) {
  const rows = (payload as { rows?: Run[] })?.rows;
  requireField(Array.isArray(rows) && rows.length >= 16, 'Kaggle coverage');
  const entries = new Map<string, { row: Run; date: string; score: number; tasks: string }>();
  for (const row of rows) {
    const identity = [row.modelVersionName, row.modelVersionSlug, row.modelVersionConfigName, row.modelVersionConfigSlug,
      row.agentName, row.agentSlug, row.harnessName, row.harnessSlug];
    requireField(identity.every(s => typeof s === 'string' && s.trim()) &&
      row.harnessName === 'mini-SWE-agent' && row.harnessSlug === 'mini-swe-agent' && row.candidateClass === 'agent', 'Kaggle identity');
    requireField(Array.isArray(row.taskResults) && row.taskResults.length === 201, 'Kaggle task count');
    const items = row.taskResults.filter(t => t.benchmarkTaskName !== '(Overall)');
    const names = items.map(t => t.benchmarkTaskName).sort();
    requireField(items.length === 200 && new Set(names).size === 200 &&
      items.every(t => typeof t.benchmarkTaskName === 'string' && t.benchmarkTaskName.trim() && t.result?.hasNumericResult === true),
      'Kaggle task coverage');
    const result = row.taskResults.find(t => t.benchmarkTaskName === '(Overall)')?.result;
    const date = result?.evaluationDate;
    const n = result?.numericResultNullable ?? result?.numericResult;
    const value = n?.value;
    requireField(result?.hasNumericResult === true && typeof date === 'string' && /^\d{4}-\d\d-\d\dT/.test(date) &&
      Number.isFinite(Date.parse(date)) && typeof value === 'number' && value >= 0 && value <= 1 &&
      !n?.hasConfidenceInterval && !n?.hasUnevenConfidenceInterval && !n?.hasStandardDeviation &&
      (!result.numericResult || result.numericResult.value === value), 'Kaggle aggregate');
    const key = JSON.stringify([...identity, date]);
    requireField(!entries.has(key), 'duplicate Kaggle run');
    entries.set(key, { row, date, score: value * 100, tasks: JSON.stringify(names) });
  }
  return entries;
}

export function programBenchKaggle(full: unknown, near: unknown, average: unknown): LeaderboardRow[] {
  const [runs, almostRuns, testRuns] = [full, near, average].map(kaggleRuns);
  requireField(runs.size === almostRuns.size && runs.size === testRuns.size, 'Kaggle board sizes');
  const rows: LeaderboardRow[] = [];
  const identities = new Set<string>();
  let tasks: string | undefined;
  for (const [key, run] of runs) {
    const a = almostRuns.get(key), t = testRuns.get(key);
    tasks ??= run.tasks;
    requireField(a && t && tasks === run.tasks && tasks === a.tasks && tasks === t.tasks, 'Kaggle run or task mismatch');
    // Each solved task moves the percentage by 0.5 points on this 200-task suite.
    const score = Math.round(run.score * 2) / 2, nearScore = Math.round(a.score * 2) / 2;
    requireField(Math.abs(score - run.score) < 1e-9 && Math.abs(nearScore - a.score) < 1e-9 &&
      score <= nearScore && t.score + 1e-9 >= score + 0.95 * (nearScore - score) &&
      t.score <= nearScore + 0.95 * (100 - nearScore) + 1e-9, 'Kaggle units or thresholds');
    const r = run.row;
    const model = r.modelVersionName.trim(), setting = r.modelVersionConfigName.trim();
    // Kaggle repeats the configuration inside the agent label. Keep that text in
    // setting, so the harness still resolves to the registered mini-SWE-agent.
    const agent = r.agentName.trim().match(/^mini-swe-agent(?:[ -](\d+\.\d+\.\d+))?\s+(.+)$/i);
    requireField(agent, 'Kaggle agent name');
    const harness = agent[1] ? r.harnessName + ' ' + agent[1] : r.harnessName;
    const id = JSON.stringify([model, setting, harness]);
    requireField(!identities.has(id), 'duplicate Kaggle model setting');
    identities.add(id);
    rows.push({ model, setting, harness, score, date: run.date.slice(0, 10), source: 'kaggle',
      metrics: { almost: nearScore, testsPassed: t.score } });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'programbench',
  url: PAGE,
  feed: `${PAGE} (static HTML table, Resolved, and the chart's results array)`,
  terms: 'ProgramBench publishes a public leaderboard and links the Meta Open Source terms at https://opensource.fb.com/legal/terms/.',
  sources: { kaggle: { ...resolved, feed: [resolved, almost, passed].map(s => s.feed).join(', ') } },
  exactMetrics: ['testsPassed'],
  // the board's other two scores, which labs quote as their own measures (data/benchmarks.json)
  measures: { almost: 'almost', testsPassed: 'tests-passed' },
  stats: {
    almost: { name: 'Almost resolved', unit: '%', better: 'higher', note: 'Share of tasks passing at least 95% of tests.' },
    testsPassed: { name: 'Hidden tests passed', unit: '%', better: 'higher' },
    turns: { name: 'Turns per task', unit: 'count', better: 'lower' },
  },
  aliases: {
    'GPT 6 Astra': 'gpt-6-astra',
    'GPT 5.5': 'gpt-5-5',
    'GPT 5.4': 'gpt-5-4',
    'GPT 5.4 mini': 'gpt-5-4-mini',
    'GPT 5 mini': 'gpt-5-mini',
    'Muse Wonder': 'muse-wonder',
  },
  chart: {
    title: 'Pareto',
    note: "The board's Pareto view plots the share of hidden tests passed, which it calls an unofficial metric, against cost, turns, tokens or date. This is its Turns view.",
    x: { key: 'turns', label: 'Turns per task', better: 'lower' },
    y: { key: 'testsPassed', label: '% Test Passed', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const [t] = tables(html);
    const head = t?.[0]?.map((c) => c.text);
    if (!head || head[2] !== 'Model' || head[3] !== 'Agent' || !/^Resolved/.test(head[4]) || !/^Almost/.test(head[5]) || !/^Cost/.test(head[6])) {
      throw new Error(`unexpected ProgramBench header: ${head?.join(' | ')}`);
    }
    const chart = html.match(/var results = (\[[\s\S]*?\]);/);
    type Point = { model: string; tokens?: number | null; calls?: number | null; score?: number | null; date?: number | null };
    const points = new Map<string, Point>();
    requireField(chart, 'official results chart');
    for (const r of JSON.parse(chart[1]) as Point[]) {
      requireField(r.model && !points.has(r.model), 'duplicate official chart point');
      points.set(r.model, r);
    }
    const models = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[2]?.text;
      const score = num(r[4]?.text);
      if (r.length === 1 && r[0].text === 'Load more') continue;
      requireField(model && !models.has(model) && r[3]?.text && score !== undefined && r.length === 7 &&
        [r[4], r[5]].every(c => /^\d+(?:\.\d+)?\s*%$/.test(c.text)) &&
        /^(?:\$\d+(?:\.\d+)?|TBA)$/.test(r[6].text), 'official table row');
      models.add(model);
      const p = points.get(model);
      const metrics: Record<string, number> = {};
      const almost = num(r[5]?.text);
      requireField(almost !== undefined && score >= 0 && score <= almost && almost <= 100 &&
        typeof p?.score === 'number' && p.score >= 0 && p.score <= 1 && typeof p.calls === 'number' &&
        p.calls > 0 && typeof p.tokens === 'number' && p.tokens > 0 && typeof p.date === 'number' && p.date > 0, 'official chart coverage');
      metrics.almost = almost;
      metrics.testsPassed = p.score * 100;
      metrics.turns = p.calls;
      rows.push({
        model,
        harness: r[3].text,
        score,
        cost: num(r[6]?.text),
        tokens: p.tokens,
        date: new Date(p.date).toISOString().slice(0, 10),
        metrics,
      });
    }
    // Check the official source independently so additional Kaggle runs cannot mask a loss.
    requireField(rows.length >= 30 && rows.length === points.size, 'official row count');
    const resolvedFeed = await fetchJson(resolved.feed);
    const almostFeed = await fetchJson(almost.feed);
    const scoreFeed = await fetchJson(passed.feed);
    return [...rows, ...programBenchKaggle(resolvedFeed, almostFeed, scoreFeed)];
  },
};
export default board;
