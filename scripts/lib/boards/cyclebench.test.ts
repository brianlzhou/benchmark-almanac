import { strict as assert } from 'node:assert';
import test from 'node:test';
import board, { cycleSnapshot } from '../../leaderboards/cyclebench.ts';

const systems = [
  ['gpt-6.3-astra', 'Astra 6.3', 'OpenAI', 'Codex 0.171'],
  ['google/gemini-4-neon', 'Gemini 4 Neon', 'Google', 'Antigravity CLI'],
  ['straw-110_evals_ext', 'Muse', 'Meta', 'Codex 0.171'],
  ['anthropic/claude-fable-5.2', 'Claude Fable 5.2', 'Anthropic', 'Codex / Claude Code'],
  ['moonshotai/kimi-k3.1-pro', 'Kimi K3.1 Pro', 'Moonshot AI', 'Codex 0.171'],
  ['google/gemini-4-hydrogen', 'Gemini 4 Hydrogen', 'Google', 'Antigravity CLI'],
  ['anthropic/claude-opus-5.5', 'Claude Opus 5.5', 'Anthropic', 'Codex / Claude Code'],
  ['deepseek/deepseek-v4-pro-0813', 'DeepSeek V4 Pro', 'DeepSeek', 'Codex 0.171'],
];

function fixture() {
  const domains = Object.entries(board.parts!).map(([id, part], i) => ({
    id, name: typeof part === 'string' ? part : part.name, taskCount: i < 4 ? 4 : 3,
  }));
  const tasks = domains.flatMap(d => Array.from({ length: d.taskCount }, (_, i) =>
    ({ codename: d.id + '-' + i, displayName: d.name + ' ' + i, domain: d.id })));
  const meta = { version: 'rtl-probe-vp v1.0', totalModels: 8, totalRuns: 528, trialsPerPair: 3, totalDesigns: 22,
    totalDomains: 6, totalHiddenPrograms: 1970, totalLongPrograms: 1212, topModelId: 'm0', topMeanReward: 3, topSingleRunReward: 5 };
  const counts = (n: number) => ({ long_exact: 0, partial_groups: n, compiled_zero: 0, build_fail: 0 });
  const byDomain = Object.fromEntries(domains.map(d => [d.id, 3]));
  const models = systems.map(([apiModel, name, maker, harness], i) => ({
    ...Object.fromEntries(Object.keys(board.stats!).map(k => [k, 0])),
    apiModel, name, maker, harness, id: 'm' + i, effort: 'xhigh', rank: i + 1, runs: 66,
    meanReward: 3, bestOf3: 5, maxSingleRun: 5, stdDev: 1.63, meanCppKb: 8,
    buildRate: 100, buildCount: 66, longPassed: 0, longTotal: 3636, programsTotal: 5910, outcomes: counts(66),
    domainOutcomes: Object.fromEntries(domains.map(d => [d.id, counts(3 * d.taskCount)])),
    domainScores: byDomain, domainExactShare: byDomain, domainBestOf3: byDomain,
    meanInputTokensM: harness === 'Antigravity CLI' ? null : 2,
  }));
  const runs = models.flatMap(m => tasks.flatMap(t => [1, 2, 3].map(trial =>
    ({ model: m.id, task: t.codename, trial, reward: 2 * trial - 1, outcome: 'partial_groups' }))));
  const dualMetricTasks = tasks.slice(0, 5).map(t => ({ task: t.codename, displayName: t.displayName, metricLabel: 'Functional',
    byModel: Object.fromEntries(models.map(m => [m.id, { funcAcc: 10, groupMean: 2, reward: 3, exactShare: 4 }])) }));
  const table = (rows: string[][]) => '<table>' + rows.map(row =>
    '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</table>';
  const ranking = table([['#', 'Model', 'Score ↓', 'Build %', 'Long Solves', 'Avg Time', 'Avg C++'],
    ...models.map(m => [String(m.rank), m.name + ' † ' + m.maker, '3.00%', '100.0%', '0 / 3,636', '0m', '8 KB'])]);
  const blocks = table([['Design Block', ...models.map(m => m.name === 'Muse' ? 'Meta Muse' : m.name)],
    ...domains.flatMap(d => [[d.name], ...tasks.filter(t => t.domain === d.id).map(t => [t.displayName, ...models.map(() => '3.0')])]),
    ['All-Block Aggregate', ...models.map(() => '3.00 %')]]);
  const html = () => ranking + blocks + '<script>self.__next_f.push([1,' +
    JSON.stringify(JSON.stringify({ meta, models, domains, tasks, runs, dualMetricTasks })) + '])</script>';
  return { html, models, runs, meta, dualMetricTasks };
}

const read = (html: string) => cycleSnapshot(html, '2026-12-24');
test('CycleBench keeps the 66-session mean, each harness and the unqualified Muse entry', () => {
  const { rows, tables } = read(fixture().html());
  assert.equal(rows.length, 8);
  assert.equal(rows[0].score, 3);
  assert.equal(rows[0].metrics?.bestOf3, 5);
  assert.equal(rows[1].metrics?.meanInputTokensM, undefined);
  assert.equal(rows[2].model, 'Muse');
  assert.equal(board.aliases?.Muse, undefined);
  assert.equal(tables.cyclebench.length, 13);
  assert.equal(tables.cyclebench[0].columns.length, 22);
  assert.equal(tables.cyclebench[0].rows[2].model, undefined);
  assert.equal(tables.cyclebench[0].rows[3].harnessId, undefined);
  assert.deepEqual(tables.cyclebench.at(-1)?.rows[1].values, [10, 2, 3, 4]);
});

test('CycleBench refuses changed sessions, score columns, protocols and model identities', () => {
  const a = fixture();
  assert.throws(() => read(a.html().replace('Score ↓', 'Max')), /ranking columns/);
  assert.throws(() => read(a.html().replace('3.00%', '9.00%')), /published row/);
  a.runs[1].trial = 1;
  assert.throws(() => read(a.html()), /trial coverage/);
  a.runs[1].trial = 2;
  a.runs[0].reward = 4;
  assert.throws(() => read(a.html()), /score or count/);
  const b = fixture();
  b.meta.totalHiddenPrograms++;
  assert.throws(() => read(b.html()), /protocol/);
  b.meta.totalHiddenPrograms--;
  b.models[2].apiModel = 'different-model';
  assert.throws(() => read(b.html()), /agent or setting/);
  const c = fixture();
  c.dualMetricTasks.pop();
  assert.throws(() => read(c.html()), /functional comparisons/);
});
