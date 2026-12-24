// Parsewave ranks the mean of all 66 sessions. Its best-of-three and peak
// session values describe different experiments and never replace the mean.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable, MeasureRow } from '../../src/lib/measure-tables.ts';
import { jsonAt, nextFlight, tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://parsewave.ai/cyclebench';
const codex = 'Codex 0.171', mixed = 'Codex / Claude Code', antigravity = 'Antigravity CLI';
// A generic Muse entry does not identify a released Muse checkpoint.
const identities = new Map<string, [string, string, string, string?]>([
  ['gpt-6.3-astra', ['Astra 6.3', 'OpenAI', codex, 'gpt-6-3-astra']],
  ['google/gemini-4-neon', ['Gemini 4 Neon', 'Google', antigravity, 'gemini-4-neon']],
  ['straw-110_evals_ext', ['Muse', 'Meta', codex]],
  ['anthropic/claude-fable-5.2', ['Claude Fable 5.2', 'Anthropic', mixed, 'claude-fable-5-2']],
  ['moonshotai/kimi-k3.1-pro', ['Kimi K3.1 Pro', 'Moonshot AI', codex, 'kimi-k3-1-pro']],
  ['google/gemini-4-hydrogen', ['Gemini 4 Hydrogen', 'Google', antigravity, 'gemini-4-hydrogen']],
  ['anthropic/claude-opus-5.5', ['Claude Opus 5.5', 'Anthropic', mixed, 'claude-opus-5-5']],
  ['deepseek/deepseek-v4-pro-0813', ['DeepSeek V4 Pro', 'DeepSeek', codex, 'deepseek-v4-pro-0813']],
]);
const aliases = Object.fromEntries([...identities.values()].flatMap(([name, , , id]) => id ? [[name, id]] : []));
const parts: Record<string, string> = {
  security: 'Security & Isolation', 'bus-net-fec': 'Bus, Network & FEC', 'cpu-memory': 'CPU & Memory',
  'gpu-graphics': 'GPU & Graphics', 'ai-accel': 'AI & Accelerators', storage: 'Storage & Persistence',
};
const stats = {
  bestOf3: { name: 'Best of three', unit: '%', better: 'higher', note: 'Mean of the best session for each design.' },
  maxSingleRun: { name: 'Best single session', unit: '%', better: 'higher' },
  buildRate: { name: 'Build rate', unit: '%', better: 'higher' },
  buildCount: { name: 'Successful builds', unit: 'count', better: 'higher' },
  exactShare: { name: 'Exact checkpoints', unit: '%', better: 'higher' },
  groupMean: { name: 'Mean feature group score', unit: '%', better: 'higher' },
  perfectGroups: { name: 'Perfect feature groups', unit: 'count', better: 'higher' },
  totalGroups: { name: 'Feature groups evaluated', unit: 'count' },
  programsPassed: { name: 'Programs solved', unit: 'count', better: 'higher' },
  programsTotal: { name: 'Programs tested', unit: 'count' },
  longPassed: { name: 'Long programs solved', unit: 'count', better: 'higher' },
  longTotal: { name: 'Long programs tested', unit: 'count' },
  tasksPositiveAny: { name: 'Designs with a positive reward', unit: 'count', better: 'higher' },
  tasksPositiveAll3: { name: 'Designs with three positive rewards', unit: 'count', better: 'higher' },
  taskWins: { name: 'Design wins', unit: 'count' },
  meanMinutes: { name: 'Mean session time', unit: 'minutes', better: 'lower' },
  medianMinutes: { name: 'Median session time', unit: 'minutes', better: 'lower' },
  totalHours: { name: 'Total agent hours', unit: 'hours' },
  timeoutCount: { name: 'Sessions reaching the time limit', unit: 'count' },
  timeoutRate: { name: 'Time limit rate', unit: '%' },
  cacheHitPct: { name: 'Cache hit rate', unit: '%' },
  meanInputTokensM: { name: 'Mean input tokens', unit: 'millions' },
  meanOutputTokensK: { name: 'Mean output tokens', unit: 'thousands' },
} satisfies Record<string, BoardStat>;

type Values = Record<string, number>;
type Agent = {
  id: string; name: string; maker: string; apiModel: string; rank: number; harness: string;
  effort: string; runs: number; meanReward: number; domainScores: Values;
  domainBestOf3: Values; domainExactShare: Values; domainOutcomes: Record<string, Values>; outcomes: Values;
} & Record<keyof typeof stats | 'stdDev' | 'meanCppKb', number>;
type Report = {
  meta: { version: string; totalDesigns: number; totalModels: number; totalRuns: number; trialsPerPair: number;
    totalDomains: number; totalHiddenPrograms: number; totalLongPrograms: number;
    topMeanReward: number; topSingleRunReward: number; topModelId: string };
  domains: { id: string; name: string; taskCount: number }[];
  models: Agent[];
  tasks: { codename: string; displayName: string; domain: string }[];
  dualMetricTasks: { task: string; displayName: string; metricLabel: string; byModel: Record<string, Values> }[];
  runs: { model: string; task: string; trial: number; reward: number; outcome: string }[];
};
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Review CycleBench ' + detail);
}
function value(n: number, field: string, unit = '%') {
  check(Number.isFinite(n) && n >= 0 && (unit !== '%' || n <= 100) && (unit !== 'count' || Number.isInteger(n)), field);
  return n;
}
const outcomes = {
  long_exact: 'Solved a long program', partial_groups: 'Partial feature credit',
  compiled_zero: 'Compiled with zero reward', build_fail: 'Build failed',
};
const domainIds = Object.keys(parts);

export function cycleSnapshot(html: string, retrieved: string) {
  const flight = nextFlight(html);
  const start = '{"meta":{"version":"rtl-probe-vp ';
  const at = flight.indexOf(start);
  check(at >= 0 && flight.lastIndexOf(start) === at, 'results payload');
  const { meta, models, domains, tasks, runs, dualMetricTasks } = jsonAt<Report>(flight, at);
  check(meta.version === 'rtl-probe-vp v1.0' && meta.totalDesigns === 22 && tasks.length === 22 &&
    meta.totalDomains === domainIds.length && meta.totalHiddenPrograms === 1970 && meta.totalLongPrograms === 1212 &&
    meta.totalModels === models.length && models.length === identities.size && meta.totalRuns === runs.length &&
    runs.length === 66 * models.length && meta.trialsPerPair === 3, 'protocol or incomplete results');
  check(new Set(models.map(m => m.apiModel)).size === models.length && new Set(models.map(m => m.id)).size === models.length, 'duplicate agent');
  check(domains.length === domainIds.length && domains.every((d, i) => d.id === domainIds[i] && d.name === parts[d.id] &&
    d.taskCount === tasks.filter(t => t.domain === d.id).length), 'domains');
  const blocks = new Map(tasks.map(t => [t.displayName, t]));
  const taskDomain = new Map(tasks.map(t => [t.codename, t.domain]));
  check(blocks.size === 22 && taskDomain.size === 22 && tasks.every(t => t.displayName?.trim() &&
    t.codename?.trim() && domainIds.includes(t.domain)), 'duplicate or unknown design');
  const [rankings, breakdown] = tables(html).map(t => t.map(r => r.map(c => c.text)));
  check(rankings?.length === models.length + 1 &&
    rankings[0].join('|') === '#|Model|Score ↓|Build %|Long Solves|Avg Time|Avg C++', 'ranking columns');
  check(breakdown?.length === 30 && breakdown[0].length === models.length + 1 && breakdown[0][0] === 'Design Block' &&
    breakdown.at(-1)?.[0] === 'All-Block Aggregate', 'design table');

  const rows: LeaderboardRow[] = models.map((m, i) => {
    const expected = identities.get(m.apiModel);
    check(expected && m.name === expected[0] && m.maker === expected[1] && m.harness === expected[2] &&
      m.effort === 'xhigh' && m.runs === 66, 'agent or setting ' + m.name);
    const [rank, label, score, build, long] = rankings[i + 1];
    check(m.rank === i + 1 && (!i || m.meanReward <= models[i - 1].meanReward) && rank === String(m.rank) && label === m.name + ' † ' + m.maker &&
      score === value(m.meanReward, 'mean').toFixed(2) + '%' && m.buildRate.toFixed(1) + '%' === build &&
      long === m.longPassed + ' / ' + m.longTotal.toLocaleString('en-US') &&
      breakdown[0][i + 1] === (m.name === 'Muse' ? 'Meta Muse' : m.name) &&
      breakdown.at(-1)?.[i + 1] === m.meanReward.toFixed(2) + ' %', 'published row ' + m.name);
    const sessions = runs.filter(r => r.model === m.id);
    check(sessions.length === m.runs && sessions.every(r => taskDomain.has(r.task) && [1, 2, 3].includes(r.trial) &&
      Object.hasOwn(outcomes, r.outcome)) && new Set(sessions.map(r => r.task + '/' + r.trial)).size === 66, 'trial coverage');
    // Session scores and the published mean are both rounded to two places.
    // Use the sessions as a consistency check and retain the published mean.
    const rewards = sessions.map(r => value(r.reward, 'session'));
    check(Math.abs(rewards.reduce((sum, v) => sum + v, 0) / m.runs - m.meanReward) <= 0.010001 &&
      Math.max(...rewards) === m.maxSingleRun &&
      m.programsTotal === meta.totalHiddenPrograms * meta.trialsPerPair && m.longTotal === meta.totalLongPrograms * meta.trialsPerPair &&
      Math.abs(100 * m.buildCount / m.runs - m.buildRate) <= 0.005001 &&
      m.maxSingleRun >= m.bestOf3 && m.bestOf3 >= m.meanReward && m.buildCount + m.outcomes.build_fail === m.runs &&
      m.longPassed <= m.longTotal && m.programsPassed <= m.programsTotal && m.perfectGroups <= m.totalGroups &&
      m.tasksPositiveAll3 <= m.tasksPositiveAny && m.tasksPositiveAny <= tasks.length, 'score or count mismatch');
    const metrics: Values = {};
    for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
      if (['meanInputTokensM', 'meanOutputTokensK', 'cacheHitPct'].includes(key) && m[key] === null && m.harness === antigravity) continue;
      metrics[key] = value(m[key], key, stats[key].unit);
    }
    for (const id of domainIds) metrics[id] = value(m.domainScores[id], id);
    for (const key of Object.keys(outcomes)) {
      const subset = sessions.filter(r => r.outcome === key);
      check(m.outcomes[key] === subset.length && domainIds.every(id =>
        m.domainOutcomes[id][key] === subset.filter(r => taskDomain.get(r.task) === id).length), 'session outcomes');
    }
    return { model: m.name, harness: m.harness === codex ? 'Codex' : m.harness,
      setting: m.harness === codex ? codex + ' · ' + m.effort : m.effort,
      score: m.meanReward, trials: 3, metrics, preserveSourceNumbers: true };
  });
  check(meta.topModelId === models[0].id && meta.topMeanReward === Math.max(...rows.map(r => r.score)) &&
    meta.topMeanReward === models[0].meanReward && meta.topSingleRunReward === Math.max(...models.map(m => m.maxSingleRun)), 'summary');

  const designs = new Map<string, number[]>();
  let group = '';
  for (const line of breakdown.slice(1, -1)) {
    if (line.length === 1) { group = line[0].split(' · ')[0]; continue; }
    const label = line[0].split(/ \d+ progs /)[0], block = blocks.get(label);
    check(block && parts[block.domain] === group && !designs.has(label) && line.length === models.length + 1, 'design ' + label);
    designs.set(label, line.slice(1).map(s => {
      check(/^\d+\.\d$/.test(s), 'design cell');
      return value(Number(s), label);
    }));
  }
  check(designs.size === 22, 'design coverage');
  const tablesOut: MeasureTable[] = [];
  function add(key: string, title: string, anchor: string, locator: string, columns: MeasureColumn[],
    cells: (m: Agent, i: number) => number[]) {
    const entries = models.map((m, i): MeasureRow => ({
      label: m.name, setting: m.harness + ' · ' + m.effort,
      ...(aliases[m.name] ? { model: aliases[m.name] } : {}),
      ...(m.harness === mixed ? {} : { harnessId: m.harness === codex ? 'codex' : 'antigravity' }),
      values: cells(m, i),
    }));
    tablesOut.push({ key, title, source: url + '#' + anchor, locator, retrieved,
      condition: 'Each agent ran three sessions per design at the highest reasoning effort, with three hours per session.',
      note: 'Parsewave groups Codex and Claude Code together for the two Claude entries. It identifies the Meta entry only as Muse.',
      columns, rows: entries });
  }
  const percentages = (names: string[], description: string): MeasureColumn[] => names.map(name =>
    ({ name, definition: description + ' for ' + name + '.', unit: '%', kind: 'score', better: 'higher' }));
  add('design-means', 'Mean reward by design', 'blocks', '22-Block Breakdown',
    percentages([...designs.keys()], 'Mean reward across three sessions'), (_, i) => [...designs.values()].map(v => v[i]));
  add('domain-best-of-three', 'Best of three by domain', 'leaderboard', 'Model Rankings, best of three',
    percentages(Object.values(parts), 'Mean best-of-three reward'), m => domainIds.map(d => value(m.domainBestOf3[d], d)));
  add('domain-exact-checkpoints', 'Exact checkpoints by domain', 'leaderboard', 'Model Rankings, exact checkpoints',
    percentages(Object.values(parts), 'Share of checkpoints with exact timing'), m => domainIds.map(d => value(m.domainExactShare[d], d)));
  const statistic = (name: string, definition: string, unit = 'count'): MeasureColumn =>
    ({ name, definition, unit, kind: 'stat', better: null });
  add('session-outcomes', 'Outcomes across all 66 sessions', 'outcomes', 'Verification Outcomes',
    [...Object.values(outcomes).map(name => statistic(name, 'Sessions in the category “' + name + '”.')),
      statistic('Reward standard deviation', 'Dispersion of the 66 session rewards.', 'percentage points'),
      statistic('Mean C++ size', 'Mean size of the submitted C++ files.', 'KB')],
    m => [...Object.keys(outcomes).map(k => m.outcomes[k]), value(m.stdDev, 'standard deviation'), value(m.meanCppKb, 'C++ size', 'KB')]);
  for (const [key, title] of Object.entries(outcomes)) {
    add('domain-' + key.replaceAll('_', '-'), title + ' by domain', 'outcomes', 'Verification Outcomes, by domain',
      Object.values(parts).map(name => statistic(name, 'Sessions in the category “' + title + '” for ' + name + '.')),
      m => domainIds.map(d => m.domainOutcomes[d][key]));
  }
  // These five panels compare functional correctness and timing at the
  // publisher's higher precision. No panel contributes an extra ranked run.
  check(dualMetricTasks.length === 5 && new Set(dualMetricTasks.map(t => t.task)).size === 5, 'functional comparisons');
  for (const t of dualMetricTasks) {
    check(blocks.get(t.displayName)?.codename === t.task && /^[a-z0-9-]+$/.test(t.task) &&
      t.metricLabel?.trim() && Object.keys(t.byModel).length === models.length, 'functional comparison label');
    add('function-' + t.task, t.displayName + ' · function and timing', 'chasm', 'Functional Chasm, ' + t.displayName,
      percentages([t.metricLabel, 'Feature group score', 'Cycle-exact reward', 'Exact checkpoints'], 'Published percentage'),
      m => ['funcAcc', 'groupMean', 'reward', 'exactShare'].map(k => value(t.byModel[m.id][k], k)));
  }
  return { rows, tables: { cyclebench: tablesOut } };
}

const board: Leaderboard = {
  benchmark: 'cyclebench', url, feed: url, host: 'Parsewave', aliasesOnly: true, aliases, parts, stats, harnesses: 'system',
  terms: 'Public aggregate results credited to Parsewave. The grading programs remain private.',
  async fetch() { return cycleSnapshot(await fetchText(url), new Date().toISOString().slice(0, 10)).rows; },
  async fetchWithTables(_, retrieved) { return cycleSnapshot(await fetchText(url), retrieved); },
};
export default board;
