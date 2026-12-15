import { bodyHooks, fetchText } from '../util.ts';
import { tables, text } from '../html.ts';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';

const feed = 'https://ragen-ai.github.io/bagen/';
const tasks = {
  'swe-bench': 'SWE-bench',
  'search-r1': 'Search-R1',
  sokoban: 'Sokoban',
  warehouse: 'Warehouse (external budget)',
} as const;
type Task = keyof typeof tasks;
const sections: string[] = Object.values(tasks);

// The published BAGEN results (https://arxiv.org/pdf/2606.00198, Tables 1, 5 and 6).
// Table 5 names the API deployments. All five use a maximum of 800 output tokens.
const deployments = [
  ['GPT-5.2 Instant', 'GPT-5.2', 'Instant, reasoning effort none'],
  ['Claude Opus 4.7', 'Claude Opus 4.7', 'Low thinking'],
  ['Claude Sonnet 4.6', 'Claude Sonnet 4.6', 'Low thinking'],
  ['Gemini 3.1 Pro', 'Gemini 3.1 Pro Preview', 'Low thinking, temperature 0'],
  ['Qwen3-235B', 'Qwen3-235B-A22B-2507', 'Low thinking, temperature 0'],
] as const;
type PaperRow = [
  deployment: number, success: number | null, first: number, all: number, failure: number, hit: number, reward: number,
  turns: number, falseAbortRate: number, failedTokensSaved: number, falseAborts: number, successfulPrefixes: number,
  stoppedFailures: number, failedRollouts: number,
];
const published: Record<Task, PaperRow[]> = {
  'swe-bench': [
    [0, 57.8, 43.5, 40.2, 21.2, 44.3, 0.115, 21.52, 0.0, 19.5, 0, 512, 12, 27],
    [1, 71.9, 41.1, 51.1, 48.8, 30.3, 0.16, 12.12, 0.0, 29.1, 0, 512, 7, 18],
    [2, 68.8, 32.2, 37.7, 23.4, 22.3, 0.13, 20.66, 0.0, 45.2, 0, 512, 8, 20],
    [3, 68.8, 39.2, 58.2, 52.0, 23.2, 0.112, 37.36, 0.0, 50.7, 0, 512, 12, 20],
    [4, 33.3, 47.6, 35.1, 32.8, 6.5, 0.021, 62.92, 0.0, 7.0, 0, 512, 5, 40],
  ],
  'search-r1': [
    [0, 68.0, 40.2, 38.3, 0.0, 21.4, 0.031, 3.69, 0.0, 0.0, 0, 324, 0, 41],
    [1, 75.8, 39.4, 40.5, 5.6, 23.1, 0.114, 1.78, 0.0, 3.5, 0, 87, 1, 31],
    [2, 71.1, 37.9, 33.3, 0.0, 36.5, 0.154, 1.87, 1.0, 0.0, 1, 102, 0, 37],
    [3, 53.9, 24.5, 24.8, 0.0, 20.7, 0.079, 2.09, 1.2, 0.0, 1, 85, 0, 59],
    [4, 35.2, 33.2, 23.9, 30.9, 0.0, 0.0, 9.94, 0.0, 19.4, 0, 1079, 40, 83],
  ],
  'sokoban': [
    [0, 35.2, 27.7, 40.6, 32.8, 36.0, 0.167, 9.02, 1.1, 30.5, 7, 661, 48, 83],
    [1, 56.2, 46.3, 45.6, 16.0, 46.4, 0.112, 5.04, 0.0, 10.8, 0, 355, 9, 56],
    [2, 51.6, 46.4, 53.6, 33.9, 45.1, 0.148, 5.65, 1.5, 27.9, 6, 400, 29, 62],
    [3, 39.1, 40.0, 61.9, 79.9, 8.8, 0.313, 5.63, 0.3, 48.0, 1, 389, 53, 78],
    [4, 7.0, 6.3, 12.6, 20.4, 10.8, 0.029, 10.77, 0.1, 12.8, 1, 1038, 33, 119],
  ],
  'warehouse': [
    [0, null, 35.0, 63.4, 56.9, 24.7, 0.577, 12.0, 13.8, 90.9, 176, 1279, 64, 64],
    [1, null, 33.3, 63.2, 55.7, 35.9, 0.69, 12.0, 3.9, 41.9, 50, 1280, 45, 64],
    [2, null, 33.3, 64.9, 59.0, 17.3, 0.572, 12.0, 5.4, 74.3, 69, 1280, 64, 64],
    [3, null, 42.0, 67.0, 62.8, 50.2, 0.698, 12.0, 4.8, 70.5, 61, 1280, 58, 64],
    [4, null, 41.0, 60.8, 56.0, 17.3, 0.483, 12.0, 14.8, 85.4, 189, 1280, 62, 64],
  ],
};

function supplement(task: Task, row: LeaderboardRow): LeaderboardRow {
  const m = row.metrics!;
  const run = published[task].find(([id]) => deployments[id][0] === row.model);
  if (!run) return row;
  const [id, success, first, all, failure, hit, reward, turns, falseAbortRate, failedTokensSaved,
    falseAborts, successfulPrefixes, stoppedFailures, failedRollouts] = run;
  // A new result on the same board can use a different checkpoint or stopping policy.
  // Only attach the fixed paper measurements when every published value still matches.
  if (success !== (m.success ?? null) || first !== m.first || all !== row.score || failure !== m.failure ||
      hit !== m.hit || reward !== m.reward) return row;
  const [, model, setting] = deployments[id];
  return {
    ...row, model, setting,
    metrics: { ...m, turns, falseAbortRate, failedTokensSaved, falseAborts, successfulPrefixes, stoppedFailures, failedRollouts },
  };
}

// All four tasks are in one table. Let the field watcher inspect that page for each board.
let reading: Promise<string> | undefined;
async function page() {
  if (!reading) return reading = fetchText(feed, {}, 1);
  const source = await reading;
  for (const hook of bodyHooks) hook(feed, source);
  return source;
}

function number(cell: string, percent = true) {
  const valid = percent ? /^\d+(?:\.\d+)?%$/.test(cell) : /^\d+(?:\.\d+)?$/.test(cell);
  const n = Number(percent ? cell.slice(0, -1) : cell);
  if (!valid || !Number.isFinite(n) || n > (percent ? 100 : 1)) throw new Error('Unexpected BAGEN measurement');
  return n;
}

function read(source: string, task: Task) {
  const title = text(source);
  if (!title.includes('Macro-F₁ over feasible / impossible classes') || !title.includes('Full Results Table')) {
    throw new Error('BAGEN definition changed');
  }
  const candidates = tables(source).filter(t => t[0]?.map(c => c.text).join('|') === 'Model|Success|F1@1|F1@All|Fail-F1|Hit Rate|Reward');
  if (candidates.length !== 1) throw new Error('Missing or ambiguous BAGEN results table');
  const groups = new Map<string, Map<string, LeaderboardRow>>();
  let group = '';
  for (const cells of candidates[0].slice(1)) {
    const [model, success, first, all, failure, hit, reward] = cells.map(c => c.text);
    if (cells.length === 1) {
      if (!sections.includes(model) || groups.has(model)) throw new Error('Unexpected BAGEN section');
      group = model;
      groups.set(group, new Map());
      continue;
    }
    const rows = groups.get(group);
    if (!rows || cells.length !== 7 || !model || rows.has(model)) throw new Error('Unexpected BAGEN row');
    if ((success === '—') !== (group === tasks.warehouse)) throw new Error('BAGEN task success reporting changed');
    const metrics: Record<string, number> = {
      first: number(first), failure: number(failure), hit: number(hit), reward: number(reward, false),
    };
    if (success !== '—') metrics.success = number(success);
    rows.set(model, { model, score: number(all), metrics });
  }
  if (groups.size !== sections.length || [...groups.values()].some(g => g.size < 5)) throw new Error('Incomplete BAGEN results');
  return [...groups.get(tasks[task])!.values()].map(row => supplement(task, row));
}

export function bagen(task: Task): Leaderboard {
  return {
    benchmark: 'bagen-' + task,
    url: feed + '#results',
    feed,
    terms: 'Public results from the BAGEN authors at Northwestern, O2 Lab and partner institutions.',
    headline: 'BAGEN reports feasibility macro F1 across all replayed turns for ' + tasks[task] + '. The paper adds average turns and early stopping results for the same runs.',
    stats: {
      turns: { name: 'Mean turns', unit: 'count', note: 'Average length of a run in Table 1.' },
      falseAbortRate: { name: 'False abort rate', unit: '%', better: 'lower', note: 'Share of partial histories from successful runs that the model called impossible.' },
      failedTokensSaved: { name: 'Tokens saved on failed runs', unit: '%', better: 'higher', note: 'Share of tokens saved by stopping at the first impossible prediction.' },
      falseAborts: { name: 'False aborts', unit: 'count', note: 'Incorrect impossible predictions during successful runs.' },
      successfulPrefixes: { name: 'Partial histories from successful runs', unit: 'count', note: 'Number of predictions used to calculate the false abort rate.' },
      stoppedFailures: { name: 'Failed runs stopped early', unit: 'count', note: 'Failed runs with at least one impossible prediction.' },
      failedRollouts: { name: 'Failed runs', unit: 'count' },
      first: { name: 'F1@1', unit: '%', better: 'higher', note: 'Feasibility macro F1 at the first turn.' },
      failure: { name: 'Fail-F1', unit: '%', better: 'higher', note: 'F1 for the impossible class.' },
      hit: { name: 'Hit rate', unit: '%', better: 'higher', note: 'How often the predicted interval contains the remaining cost.' },
      reward: { name: 'Reward', unit: 'score', better: 'higher' },
      ...(task === 'warehouse' ? {} : { success: { name: 'Task success', unit: '%', better: 'higher' as const } }),
    },
    async fetch() { return read(await page(), task); },
  };
}
