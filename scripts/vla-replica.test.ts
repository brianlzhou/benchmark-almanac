import assert from 'node:assert/strict';
import test from 'node:test';
import board from './leaderboards/vla-replica.ts';
import { checkMeasureTables } from '../src/lib/measure-tables.ts';

const policies = ['ACT', 'DiT-D', 'DiT-F', 'SmolVLA', 'X-VLA', 'π₀', 'π₀.₅', 'MolmoAct2-SO100_101', 'GR00T N1.7'];
const tasks = ['Put bread on plate', 'Put bowl on coaster', 'Stack block on block', 'Put all blocks into box',
  'Fold towel', 'Open oven', 'Erase whiteboard', 'Shake pepper n times', 'Lift bowl n times', 'Press button n times'];
const models = ['GPT-6.2 Astra', 'Gemini-4 Neon', 'Claude Fable 5.2'];
const row = (values: string[]) => '<tr>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
const table = (rows: string[]) => '<table>' + rows.join('') + '</table>';

// Keep model columns in a different order from the ranking. The task values are synthetic.
const fields = ['Training type', 'Dataset size', 'Batch size', 'Training steps', 'GPUs', 'GPU type',
  'Action chunk size', 'Number of action steps', 'Vision encoder', 'Implementation', 'Learning rate'];
const parameters = table([
  row(['Parameter', ...policies]),
  ...fields.map((field, i) => row([field, ...policies.map((_, j) =>
    [j < 3 ? 'From scratch' : 'Fine-tuning', '500 demos', j < 3 ? '128' : '16', '40K', '2', 'H200',
      '32', j === 1 ? '24' : '32', 'Default', 'LeRobot', 'Default'][i])])),
]);
const id = table([
  row(['Rank', 'Method', '<button class="active">Average</button>', ...tasks, 'Video']),
  ...policies.toReversed().map((name, i) => row([String(i + 1),
    '<span>' + name + '</span><a href="#ref-1" aria-label="Reference 1">1</a>',
    '0.42 ± 0.06', '0.80 ± 0.00', '0.87 ± 0.12', '0.00 ± 0.00', '0.29 ± 0.08', '1.00 ± 0.00',
    '0.47 ± 0.31', '0.40 ± 0.20', '0.20 ± 0.00', '0.07 ± 0.12', '0.13 ± 0.12', 'Run 1 Run 2 Run 3'])),
]);
const zero = table([
  row(['Model', tasks[1], tasks[4], tasks[6], tasks[9], tasks[3], 'Avg.', 'Avg. runtime', 'Video'])
    .replace('<td>Avg. runtime', '<td title="Average full episode runtime, including inference">Avg. runtime'),
  ...models.map((name, i) => row([name + '<sup><a href="#zero-shot-ref-' + (i + 1) + '">[' + (i + 1) + ']</a></sup>',
    '0.80', '1.00', '0.40', '0.40', '0.00', '0.52', [5, 12, 20][i] + ' min', 'Watch rollouts'])),
]);
const html = 'Models act without task-specific training or access to those demonstrations.' +
  '<section id="so101-fine-tuning">500 demonstrations, 50 per training task. ' +
  '10 in-distribution (ID) and 8 out-of-distribution (OOD) tasks. 15 trials across three rounds of five predefined scenes. ' +
  'A trial succeeds only if the robot completes the instructed task and returns to its home pose. ' +
  'We report the mean and standard deviation across rounds for each task’s success rate and for the overall average. ' +
  '<button class="active">VLA-Replica-<!-- -->ID</button><button class="">VLA-Replica-<!-- -->OOD</button>' +
  id + parameters + '</section><section id="so101-zero-shot">' +
  'Models use high reasoning effort on five tasks from the SO-101 OOD set, with five predefined scenes per task. ' +
  'They act through a shared robot control interface. We report the average across the five tasks.' + zero + '</section>';

async function read(body: string) {
  const before = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async url => {
    assert.equal(url, board.url);
    calls++;
    return new Response(body);
  };
  try {
    return await board.fetchWithTables!(label => label === models[0] ? 'gpt-6-2-astra' : undefined, '2026-12-22');
  } finally {
    globalThis.fetch = before;
    assert.equal(calls, 1);
  }
}

test('VLA-Replica preserves the ID average and keeps SDs separate from scores', async () => {
  const { rows, tables } = await read(html);
  assert.deepEqual(rows.map(r => r.model), policies.map((name, i) =>
    name + (i < 3 ? ' (VLA-Replica from scratch)' : ' (VLA-Replica fine-tune)')).toReversed());
  assert.equal(rows.at(-1)?.setting, 'From scratch, in-distribution, 500 demonstrations');
  assert.deepEqual(Object.values(board.parts!), tasks);
  assert.equal(rows[0].setting, 'Fine-tuning, in-distribution, 500 demonstrations');
  assert.equal(rows[0].score, 42);
  assert.equal(rows[0].metrics?.sd, 6);
  assert.equal(rows[0].metrics?.collect, 29);
  assert.equal(rows[0].metrics?.collectSd, 8);
  assert.equal(rows[0].metrics?.towel, 100);
  assert.equal(rows[0].metrics?.towelSd, 0);
  assert.equal(rows[0].metrics?.batch, 16);
  assert.equal(rows.at(-1)?.metrics?.batch, 128);
  assert.equal(rows.at(-2)?.metrics?.actions, 24);
  assert.equal(rows[0].metrics?.steps, 40000);
  assert.ok(rows.every(r => r.low === undefined && r.high === undefined));
  assert.ok(rows.every(r => Object.keys(r.metrics!).length === 27));
  checkMeasureTables(tables, new Set([board.benchmark]), new Set(['gpt-6-2-astra']));
  const [t] = tables[board.benchmark];
  assert.equal(tables[board.benchmark].length, 1);
  assert.equal(t.key, 'so101-zero-shot');
  assert.deepEqual(t.rows.map(r => r.label), models);
  assert.equal(t.rows[0].model, 'gpt-6-2-astra');
  assert.equal(t.rows[1].model, undefined);
  assert.deepEqual(t.rows[0].values, [52, 80, 100, 40, 40, 0, 5]);
  assert.equal(t.columns[6].kind, 'stat');
  assert.equal(t.columns[6].unit, 'minutes');
  assert.equal(t.columns[6].better, 'lower');
});

test('VLA-Replica rejects malformed captures and recovers without stale state', async () => {
  for (const [from, to] of [
    ['so101-fine-tuning', 'pi-per'], ['so101-zero-shot', 'other'], ['<!-- -->ID', '<!-- -->OOD'],
    ['15 trials', '10 trials'], ['standard deviation', 'standard error'], ['500 demonstrations', '50 demonstrations'],
    ['Run 1 Run 2 Run 3', 'Run 1 Run 2'], ['Put all blocks into box', 'Stack block on block'],
    ['0.42 ± 0.06', '0.99 ± 0.06'], ['0.29 ± 0.08', '0.29'], ['0.29 ± 0.08', '0.29 ± -0.08'],
    ['0.42 ± 0.06', '0.42 ± 0.99'], ['1.00 ± 0.00', '1.00 ± 0.01'], ['0.42 ± 0.06', '0.42 ± -0.01'],
    ['0.87 ± 0.12', '1.01 ± 0.12'], ['0.13 ± 0.12', '0.13 ± 0.12?'],
    ['<span>π₀</span>', '<span>ACT</span>'], ['#ref-1', '#ref-2'], ['<td>DiT-D</td>', '<td>ACT</td>'],
    ['500 demos', '400 demos'], ['From scratch', 'Fine-tuning'], ['40K', '40'], ['<td>128</td>', '<td>0</td>'],
    ['high reasoning', 'low reasoning'], ['five predefined scenes per task', 'four predefined scenes per task'],
    ['without task-specific training', 'with task-specific training'], ['including inference', 'excluding inference'],
    ['>0.80</td>', '>0.75</td>'], ['>0.52</td>', '>0.48</td>'], ['5 min', '0 min'], ['5 min', '5 s'],
    ['Gemini-4 Neon', 'GPT-6.2 Astra'], ['Claude Fable 5.2', 'Another model'], ['#zero-shot-ref-1', '#zero-shot-ref-2'],
    [zero, ''], [parameters, ''], [zero, zero + zero], [id, id + id],
  ]) {
    const changed = html.replace(from, to);
    assert.notEqual(changed, html, from);
    await assert.rejects(read(changed), /VLA-Replica/, from);
  }
  assert.equal((await read(html)).rows.length, 9);
});
