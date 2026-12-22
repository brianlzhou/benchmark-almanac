import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRoboMME } from '../../leaderboards/robomme.ts';
import plus from '../../leaderboards/robomme-plus.ts';

const suites = {
  Counting: ['BinFill', 'PickXtimes', 'SwingXtimes', 'StopCube'],
  Permanence: ['VideoUnmask', 'VideoUnmaskSwap', 'ButtonUnmask', 'ButtonUnmaskSwap'],
  Reference: ['PickHighlight', 'VideoRepick', 'VideoPlaceButton', 'VideoPlaceOrder'],
  Imitation: ['MoveCube', 'InsertPeg', 'PatternLock', 'RouteStick'],
};
const keys = Object.values(suites).flat();
const day = '2026-12-21';
const grid = (x: number) => Object.fromEntries(keys.map(k => [k, x]));
function fixture() {
  const extra = { tags: ['extra_data'] };
  const authors = { author_result: { tasks: grid(0.75) } };
  const models = [
    ...['Human', 'SimpleSG+Oracle', 'GroundSG+Oracle'].map(name => ({ name, baseline: true })),
    { name: 'GR-SAC', tags: ['open_sourced_model', 'interaction'], ...authors, training_data_scale: 0,
      training_rollouts: { total: 201, lower_bound: true, display_label: '≥200' } },
    { name: 'GPS-VLA', training_data_scale: 1, training_data_scale_note: '1,600 official demonstrations', training_rollouts: { total: 0 } },
    { name: 'GPS-VLA', ...extra, reference_only: true, training_data_scale: 2.2,
      evaluation_note: 'Test failures guided data collection.', training_demo_count: 3588,
      training_data_scale_note: '3,588 training episodes: 1,600 official demonstrations, 1,737 scripted solver demonstrations and 251 policy corrections.' },
    { name: 'SimpleMemVLA', training_data_scale: 1 },
    { name: 'SimpleMemVLA', ...extra, ...authors, training_data_scale: 2 },
    { name: 'Extra', ...extra, ...authors },
    ...Array.from({ length: 33 }, (_, i) => ({ name: 'Method' + i })),
  ].map(m => ({ ...m, tasks: grid(0) }));
  models[4].tasks = grid(0.99375);
  const data = { task_suites: structuredClone(suites), task_suites_labels: {
    Counting: 'temporal memory', Permanence: 'spatial memory', Reference: 'object memory', Imitation: 'procedural memory',
  }, models };
  const split = ['GPS-VLA', 'GPS-VLA', 'Method0', 'Method1', 'Method2', 'Method3', 'Method4'].map((name, i) =>
    "{name: '" + name + "', " + (i === 1 ? 'scale: 2.2, ' : '') +
    "link: 'https://example.org/results', attempts: 20, successes: " + JSON.stringify(grid(i)) + '}').join(',\n');
  const page = () => 'var RESULTS = ' + JSON.stringify(data) + ';\nvar OOD_MODELS = [\n' + split + '\n].map(function(entry) {});';
  return { data, models, page };
}

test('RoboMME separates checkpoints, controls, author measurements and generalization trials', () => {
  const { page } = fixture();
  const html = page().replace('"BinFill":0,', '"BinFill":0 / 20,\n // source annotation\n');
  const { rows, tables } = parseRoboMME(html, day);
  assert.equal(rows.length, 38);
  const policy = rows.find(r => r.model === 'GPS-VLA (1×)')!;
  assert.equal(policy.score, 99.38);
  assert.equal(policy.metrics!.counting, 99.38);
  assert.equal(rows.find(r => r.model === 'SimpleMemVLA (2×)')?.score, 0);
  assert(rows.some(r => r.model === 'SimpleMemVLA (1×)'));
  assert(rows.some(r => r.model === 'Extra'));
  assert(!rows.some(r => /2\.2×|Human|Oracle/.test(r.model)));
  const gr = rows.find(r => r.model === 'GR-SAC')!;
  assert.equal(gr.setting, 'Interaction');
  assert.equal(gr.score, 0);
  const [ref, controls, authors, ood] = tables.robomme;
  assert.deepEqual(ref.rows.map(r => r.label), ['GR-SAC', 'GPS-VLA (2.2×)']);
  assert.equal(ref.rows[1].model, 'gps-vla-2-2x');
  assert.equal(ref.rows[0].values[0], gr.score);
  assert(ref.condition.includes('rank GR-SAC under Interaction'));
  assert.equal(controls.rows.length, 3);
  assert.deepEqual(authors.rows.map(r => r.values[0]), [75, 75, 75]);
  assert.deepEqual(ood.rows.slice(0, 2).map(r => [r.model, r.values[0], r.values[21], r.values[22]]),
    [['gps-vla-1x', 0, 20, 0], ['gps-vla-2-2x', 5, 20, 1]]);
});

test('RoboMME rejects drift instead of accepting incomplete comparisons', () => {
  const { page } = fixture();
  const html = page();
  for (const [from, to] of [
    ['"baseline":true', '"baseline":false'], ['"reference_only":true', '"reference_only":false'],
    ['"GR-SAC"', '"GR-SAC","reference_only":true'], ['"interaction"', '"extra_data"'],
    ['"total":201', '"total":200'], ['"display_label":"≥200"', '"display_label":"200"'],
    ['"training_data_scale":0', '"training_data_scale":1'],
    ['"training_demo_count":3588', '"training_demo_count":3587'], ['Test failures', 'Validation failures'],
    ['251 policy corrections', '251 attempts'], ['"training_demo_count"', '"training_rollouts":{"total":251},"training_demo_count"'],
    ['"training_data_scale":1', '"training_data_scale":2.2'], ['"lower_bound":true', '"lower_bound":false'],
    ['"BinFill":0,', ''], ['"BinFill":0,', '"BinFill":null,'], ['"BinFill":0,', '"Unknown":0,'],
    ['"BinFill":0,', '"BinFill":1.01,'], ['"BinFill":0,', '"BinFill":-0.01,'],
    ['"Method3"', '"Method4"'], ['"temporal memory"', '"other"'], ['"BinFill",', '"NewTask",'],
    ['attempts: 20', 'attempts: 0'], ['"BinFill":6,', '"BinFill":21,'], ['"BinFill":6,', '"BinFill":3.2,'],
    ["name: 'Method2'", "name: 'Method1'"], ['scale: 2.2', 'scale: 9'], ['var OOD_MODELS', 'var OTHER'],
    ['var RESULTS', 'var INPUT'],
  ]) {
    assert(html.includes(from), from);
    assert.throws(() => parseRoboMME(html.replace(from, to), day), /RoboMME/, from);
  }
  assert.throws(() => parseRoboMME(html + html, day), /ambiguous/);
  const short = fixture();
  short.models.pop();
  assert.throws(() => parseRoboMME(short.page(), day), /incomplete comparison/);
});

test('RoboMME-Plus binds the bare GPS-VLA label only to its 1× method ID', async t => {
  const methods = Array.from({ length: 30 }, (_, i) => ({ name: 'Demo' + i, id: 'demo-' + i, results: grid(0) }));
  Object.assign(methods[0], { name: 'GPS-VLA', id: 'gps-vla-1x' });
  Object.assign(methods[1], { name: 'GPS-VLA (2.2×)', id: 'gps-vla-extra-data' });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ methods }));
  assert.equal((await plus.fetch()).length, 30);
  [methods[0].id, methods[1].id] = [methods[1].id, methods[0].id];
  await assert.rejects(plus.fetch(), /identity/);
  [methods[0].id, methods[1].id] = [methods[1].id, methods[0].id];
  methods[2].id = methods[0].id;
  await assert.rejects(plus.fetch(), /identity/);
});
