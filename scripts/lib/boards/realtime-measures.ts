import { realtimeEntries, realtimePage } from './realtime-bundle.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

const source = 'https://realtimeagents.org/#/leaderboard';
type Group = 'web' | 'game';
type Latency = { latencyMean: number; latencySamples: number };
type Entry = Latency & {
  name: string; model: string; effort: string; scope?: string; cohort: string; total: number;
  categories: Record<Group, Latency & { total: number; solved: number }>;
};
export interface Config {
  tasks: Record<string, (number | null)[]>;
  runCounts: number[];
  trials: Record<string, { solved: boolean }[]>;
  entry: Entry & {
    id: string; harnesses?: string[]; latencyP50: number; latencyP95: number;
    episodes: { task: string; category: Group }[];
  };
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Realtime-Bench changed ' + field);
}
function validLatency(v: Latency) {
  return Number.isFinite(v.latencyMean) && v.latencyMean >= 0 && Number.isInteger(v.latencySamples) && v.latencySamples > 0;
}
function checkLatency(e: Entry, webOnly: boolean) {
  const { web, game } = e.categories;
  check(e.total === 50 && web.total === 30 && game.total === (webOnly ? 0 : 20), 'task counts');
  check(validLatency(e) && validLatency(web) && (webOnly ? game.latencySamples === 0 : validLatency(game)) &&
    web.latencySamples + game.latencySamples === e.latencySamples, 'latency samples');
}

// The board samples k of a task's first three runs without replacement. pass^k
// requires k successes and pass@k requires at least one. At k=1 they coincide.
export function passRates(solved: number[]) {
  check(solved.length && solved.every(n => Number.isInteger(n) && n >= 0 && n <= 3), 'three-run outcomes');
  // The source rounds to ten places internally and displays two.
  const rate = (f: (s: number) => number) =>
    Number(Number((100 * solved.reduce((n, s) => n + f(s), 0) / solved.length).toFixed(10)).toFixed(2));
  return [
    rate(s => s / 3), rate(s => s * (s - 1) / 6), rate(s => +(s === 3)),
    rate(s => 1 - (3 - s) * (2 - s) / 6), rate(s => +(s > 0)),
  ];
}
function score(name: string, definition: string, unit = '%'): MeasureColumn {
  return { name, definition, unit, kind: 'score', better: 'higher' };
}
function stat(name: string, definition: string, unit: string): MeasureColumn {
  return { name, definition, unit, kind: 'stat', better: unit === 'seconds' ? 'lower' : null };
}
const pass = [
  score('pass^1', 'Chance of success in one randomly selected run. The board also calls this pass@1.'),
  score('pass^2', 'Chance of success in both of two randomly selected runs.'),
  score('pass^3', 'Share of tasks completed in all three runs.'),
  score('pass@2', 'Chance of success at least once in two randomly selected runs.'),
  score('pass@3', 'Share of tasks completed at least once in three runs.'),
];
const samples = stat('Latency samples', 'Number of decision times the authors recorded.', 'count');
const latency = stat('Mean latency (s)', 'Mean decision time in seconds.', 'seconds');

type Single = Entry & {
  id: string; singleRun: boolean; solved: number; scored: number; score: number;
  outcomes: Record<string, { solved: boolean }>;
};

function singleRun(js: string, retrieved: string, webTasks: string[], gameTasks: string[]): MeasureTable[] {
  const { data, date } = realtimeEntries<Single>(js, '1.0', retrieved);
  check(data.length === 1 && data[0].id === 'skydive' && data[0].model === 'skydive' && data[0].name === 'Skydive', 'single-run roster');
  const [e] = data;
  checkLatency(e, false);
  const { web, game } = e.categories;
  check(e.singleRun === true && e.cohort === 'single-run' && !e.scope && e.effort === 'default' &&
    e.scored === e.total && [web, game].every(c => Number.isInteger(c.solved) && c.solved >= 0 && c.solved <= c.total) &&
    e.solved === web.solved + game.solved && e.score === 100 * e.solved / e.total, 'single-run scores');
  const ids = [...webTasks, ...gameTasks];
  check(e.outcomes && Object.keys(e.outcomes).length === 50 && ids.every(id => typeof e.outcomes[id]?.solved === 'boolean') &&
    webTasks.filter(id => e.outcomes[id].solved).length === web.solved &&
    gameTasks.filter(id => e.outcomes[id].solved).length === game.solved, 'single-run outcomes');
  return [{
    source, retrieved, key: 'single-run', title: 'Realtime-Bench · One attempt per task',
    locator: 'Single-run results, updated ' + date + '.',
    condition: 'Skydive made one attempt on each of 50 tasks. The main ranking requires three runs per task.',
    columns: [
      score('Success', 'Share of all 50 tasks solved in one attempt.'),
      score('Solved', 'Tasks solved out of 50.', 'tasks'),
      score('Web solved', 'Web tasks solved out of 30.', 'tasks'),
      score('Games solved', 'Games solved out of 20.', 'tasks'),
      latency, samples,
      stat('Web latency (s)', 'Mean web decision time in seconds.', 'seconds'),
      stat('Web samples', 'Number of web decision times.', 'count'),
      stat('Game latency (s)', 'Mean game decision time in seconds.', 'seconds'),
      stat('Game samples', 'Number of game decision times.', 'count'),
    ],
    rows: [{ label: e.name, setting: e.effort, values: [e.score, e.solved, web.solved, game.solved,
      e.latencyMean, e.latencySamples, web.latencyMean, web.latencySamples, game.latencyMean, game.latencySamples] }],
  }, {
    source: realtimePage('1.0'), retrieved, key: 'single-run-tasks', title: 'Realtime-Bench · Skydive task outcomes',
    locator: 'Single-run results, updated ' + date + '.',
    condition: 'Skydive made one attempt on each task. A one means the task passed. A zero means it failed.',
    columns: ids.map(id => score(id.replace(/^(?:rt|gh|gw)_/, '').replaceAll('_', ' '), 'Successful attempts on ' + id + ' out of one.', 'runs')),
    rows: [{ label: e.name, setting: e.effort, values: ids.map(id => Number(e.outcomes[id].solved)) }],
  }];
}

export function realtimeTables(
  configs: Record<string, Config>, js: string, date: string, retrieved: string,
  resolve: (name: string) => string | undefined,
): MeasureTable[] {
  const locator = 'Wall Clock, first three runs per task. The authors dated these configurations ' + date + '.';
  const all: MeasureRow[] = [];
  const identities = new Set<string>();
  const groups: Record<Group, { ids: string[]; rates: MeasureRow[]; outcomes: MeasureRow[] }> = {
    web: { ids: [], rates: [], outcomes: [] }, game: { ids: [], rates: [], outcomes: [] },
  };
  for (const [id, { entry: e, tasks, trials, runCounts }] of Object.entries(configs)) {
    const webOnly = e.scope === 'web-only';
    check(e.cohort === 'harbor-three-run' && e.id === id && e.effort && e.model && e.model !== 'joyai-vl' &&
      (webOnly || e.scope === undefined), 'configuration');
    const identity = JSON.stringify([e.name, e.effort]);
    check(!identities.has(identity), 'duplicate model and effort');
    identities.add(identity);
    checkLatency(e, webOnly);
    check(e.latencyP50 >= 0 && Number.isFinite(e.latencyP50) && e.latencyP95 >= e.latencyP50 && Number.isFinite(e.latencyP95), 'percentiles');
    // The source keeps the suite size (50) in entry.total even for Jev.
    // Count only observed runs, and never impute a result for the games.
    const attempted = webOnly ? 30 : 50;
    check(runCounts.length === 3 && runCounts.every(n => n === attempted) &&
      e.episodes.length === attempted && new Set(e.episodes.map(x => x.task)).size === attempted &&
      Object.keys(tasks).length === attempted && Object.keys(trials).length === attempted, 'task roster');
    const model = webOnly ? undefined : resolve(e.name);
    const who = { label: e.name, ...(model ? { model } : {}), setting: e.effort };
    const total: number[] = [];
    for (const key of ['web', 'game'] as const) {
      const ids = e.episodes.filter(x => x.category === key).map(x => x.task).sort();
      const c = e.categories[key];
      check(ids.length === c.total, 'task group');
      if (!ids.length) continue;
      const group = groups[key];
      if (!group.ids.length) group.ids = ids;
      check(ids.every((k, i) => k && k === group.ids[i]), 'task identity');
      const solved = ids.map(k => {
        const runs = tasks[k];
        check(runs?.length === 3 && trials[k]?.length === 3 && runs.every((v, i) =>
          (v === 0 || v === 1) && trials[k][i].solved === Boolean(v)), 'trial outcomes');
        return runs.filter(v => v === 1).length;
      });
      total.push(...solved);
      group.rates.push({ ...who, values: [...passRates(solved), c.latencyMean, c.latencySamples] });
      group.outcomes.push({ ...who, values: solved });
    }
    if (webOnly) continue;
    const [, both, , anyTwo, anyThree] = passRates(total);
    all.push({ ...who, values: [both, anyTwo, anyThree, e.latencyP50, e.latencyP95, e.latencySamples] });
  }
  check(all.length >= 22 && groups.web.rates.length > all.length && groups.game.rates.length === all.length, 'cohorts');
  const tables: MeasureTable[] = [{
    source, retrieved, locator, key: 'repeat-runs', title: 'Realtime-Bench · Repeat attempts on all 50 tasks',
    condition: 'Each task has three recorded runs. The authors sample attempts without replacement and give each task equal weight.',
    note: 'The ranking shows pass^1, pass^3 and mean latency. This table adds the other success rates and latency percentiles.',
    columns: [pass[1], pass[3], pass[4],
      stat('Median latency (s)', 'Median decision time in seconds.', 'seconds'),
      stat('95th percentile (s)', '95th percentile of decision time in seconds.', 'seconds'), samples],
    rows: all,
  }];
  for (const key of ['web', 'game'] as const) {
    const { ids, rates, outcomes } = groups[key];
    const title = key === 'web' ? '30 web tasks' : '20 games';
    const condition = 'The authors weight each of the ' + title + ' equally. ' +
      (key === 'web' ? 'Jev ran only the web tasks.' : 'Only agents that ran all 20 games appear here.');
    tables.push({
      source, retrieved, locator, key, title: 'Realtime-Bench · Success and latency on ' + title, condition,
      columns: [...pass, latency, samples], rows: rates,
    }, {
      source, retrieved, locator, key: key + '-tasks', title: 'Realtime-Bench · Successful runs on ' + title,
      condition: 'Each cell counts successes in the first three runs of one task. A zero means all three attempts failed.',
      columns: ids.map(k => score(k.replace(/^(?:rt|gh|gw)_/, '').replaceAll('_', ' '), 'Runs that solved ' + k + ' out of three.', 'runs')),
      rows: outcomes,
    });
  }
  tables.push(...singleRun(js, retrieved, groups.web.ids, groups.game.ids));
  return tables;
}
