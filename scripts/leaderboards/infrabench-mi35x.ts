// The final 20-task sweep includes hello-rocm. InfraBench's category board omits it.
// Match jobs by identifier across the three published tables and reject mismatched releases.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const root = 'https://raw.githubusercontent.com/sammysun0711/InfraBench/HEAD/docs/';
const summary = 'infrabench-full-sweep-summary.md';
const columns = 'Job Name|Agent|Provider|Model|Result|Passed|Environment|Started (UTC+8)|Duration|Trials|Errors|Input Tokens|Output Tokens|Cached Tokens|Cost';
const categories = ['model-deployment', 'profiling-analysis', 'kernel-tuning', 'kernel-implementation', 'algorithm', 'debug-triage'];
const headings = ['Overall excl. smoke', ...categories];

function count(s: string) {
  if (!/^(?:0|[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d*)$/.test(s)) throw new Error('Invalid InfraBench count');
  return Number(s.replaceAll(',', ''));
}
function seconds(s: string) {
  const m = s.match(/^(?:(\d+)h )?(\d+)m(?: (\d+)s)?$/);
  if (!m || +m[2] >= 60 || +(m[3] ?? 0) >= 60) throw new Error('Invalid InfraBench duration');
  return +(m[1] ?? 0) * 3600 + +m[2] * 60 + +(m[3] ?? 0);
}
function keyed<T>(rows: T[], key: (row: T) => string, size: number) {
  const indexed = new Map(rows.map(row => [key(row), row]));
  if (rows.length !== size || indexed.size !== size) throw new Error('Missing or duplicate InfraBench job');
  return indexed;
}
const board: Leaderboard = {
  benchmark: 'infrabench-mi35x',
  url: 'https://github.com/sammysun0711/InfraBench/blob/HEAD/docs/' + summary,
  feed: root + summary,
  terms: 'The InfraBench team publishes its full sweeps, task scores and category results in its public repository.',
  headline: 'Share of all 20 MI35X engineering tasks passed in the final completed sweep, including the ROCm smoke test. The authors retain errors in the results.',
  harnesses: 'system',
  costPer: 'run',
  async fetch() {
    const [source, breakdown, csv] = await Promise.all([
      fetchText(this.feed), fetchText(root + 'infrabench-category-resolution-rate.md'),
      fetchText(root + 'infra-bench-job-results-heatmap.csv'),
    ]);
    const [table] = markdownTables(source);
    const [definitions, rates] = markdownTables(breakdown);
    const total = Number(source.match(/^Total included full sweeps: (\d+)$/m)?.[1]);
    if (!source.includes('final completed full sweeps') || !(total >= 22) || table?.[0]?.join('|') !== columns ||
        definitions?.[0]?.join('|') !== 'Category|Tasks|Count' || definitions.length !== 7 ||
        rates?.[0]?.join('|') !== ['Job', 'Model (Agent)', ...headings].join('|') ||
        !breakdown.includes('Total included full sweeps: ' + total)) throw new Error('Changed InfraBench tables');

    const jobs = keyed(table.slice(1), r => r[0], total);
    const raw = keyed(parseCsv(csv), r => r.job, total);
    const byCategory = keyed(rates.slice(1), r => r[0], total);
    const groups = definitions.slice(1).map(([name, labels, size], n) => {
      const tasks = labels.split(', ');
      if (categories[n] !== name || tasks.length !== count(size) || !tasks.every(t => /^[a-z0-9-]+$/.test(t))) {
        throw new Error('Changed InfraBench category');
      }
      return tasks;
    });
    const tasks = ['hello-rocm', ...groups.flat()];
    if (tasks.length !== 20 || new Set(tasks).size !== 20) throw new Error('Changed InfraBench tasks');
    const parts: Record<string, BoardPart> = {};
    const stats: Record<string, BoardStat> = {
      passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
      completedTasks: { name: 'Tasks completed', unit: 'count' },
      scheduledTasks: { name: 'Tasks scheduled', unit: 'count', note: 'Denominator of the Trials column for the full sweep.' },
      errors: { name: 'Reported errors', unit: 'count', better: 'lower' },
      duration: { name: 'Sweep duration', unit: 'seconds', better: 'lower' },
      inputTokens: { name: 'Input tokens per sweep', unit: 'tokens' },
      outputTokens: { name: 'Output tokens per sweep', unit: 'tokens' },
      cachedTokens: { name: 'Cached tokens per sweep', unit: 'tokens' },
    };
    const slices = [tasks.slice(1), ...groups];
    const ids = ['excludingSmoke', ...categories];
    for (const task of tasks) parts[task] = { name: task, group: 'Task' };
    ids.forEach((id, n) => {
      const name = n ? headings[n] : 'Excluding the smoke test';
      parts[id] = { name, group: 'Category', note: slices[n].length + ' tasks.' };
      stats[id + 'Passed'] = { name: 'Tasks passed (' + name + ')', unit: 'count', better: 'higher' };
    });

    const rows: LeaderboardRow[] = [];
    for (const [job, fields] of jobs) {
      const [, harness, provider, model, result, passed, environment, started, duration, trials, errors, input, output, cached, cost] = fields;
      const heat = raw.get(job);
      const rates = byCategory.get(job);
      const time = started.match(/^(\d{1,2})\/(\d{1,2})\/(\d\d), (\d{1,2}:\d\d [AP]M)$/);
      if (!heat || Object.keys(heat).length !== 23 || !rates || rates.length !== 9 || fields.length !== 15 ||
          rates[1] !== model + ' (' + harness + ')' || !model || !harness || !environment || !provider || !time ||
          !/^[a-z0-9.-]+$/.test(job) || trials !== '20/20' || !/^\$\d+\.\d+$/.test(cost) ||
          !/^[01]\.\d+$/.test(result) || !/^[01]\.\d+$/.test(heat.mean_reward) || +result !== +heat.mean_reward ||
          passed !== heat.pass_count + '/20' || count(heat.pass_count) / 20 !== +result) throw new Error('Inconsistent InfraBench sweep ' + job);
      const metrics: Record<string, number> = {
        passed: +heat.pass_count, completedTasks: count(trials.split('/')[0]), scheduledTasks: count(trials.split('/')[1]),
        errors: count(errors), duration: seconds(duration),
        inputTokens: count(input), outputTokens: count(output), cachedTokens: count(cached),
      };
      for (const task of tasks) {
        if (!/^[01]\.0+$/.test(heat[task])) throw new Error('Missing InfraBench verdict');
        metrics[task] = +heat[task] * 100;
      }
      // The heatmap is a cross-check only. Never replace the published score or its rounded category rates.
      const passes = (slice: string[]) => slice.filter(t => metrics[t] === 100).length;
      if (passes(tasks) !== metrics.passed) throw new Error('InfraBench heatmap conflict');
      slices.forEach((slice, n) => {
        const m = rates[n + 2].match(/^(\d+)\/(\d+) \((\d+)%\)$/);
        if (!m || +m[1] !== passes(slice) || +m[2] !== slice.length || +m[3] !== Math.round(100 * +m[1] / +m[2])) {
          throw new Error('InfraBench category conflict for ' + job);
        }
        metrics[ids[n]] = +m[3];
        metrics[ids[n] + 'Passed'] = +m[1];
      });
      const date = '20' + time[3] + '-' + time[1].padStart(2, '0') + '-' + time[2].padStart(2, '0');
      // The AMD identifier does not say that Gemma is the instruction-tuned release.
      const label = model === 'Gemma-4-31B' ? model + ' (variant unspecified)' : model;
      rows.push({ model: label, harness, date, score: Math.round(+result * 100), cost: Number(cost.slice(1)), metrics,
        setting: (model.endsWith('-FP8') ? 'FP8, ' : '') + provider + ', ' + environment + ', ' + time[4] + ' UTC+8, job ' + job });
    }
    this.parts = parts;
    this.stats = stats;
    return rows;
  },
};
export default board;
