import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradioTables, modelText, numeric } from './west-flagships.ts';
import { liteRows, type BigBenchScoreFile } from './big-bench-lite.ts';
import magebench from '../../leaderboards/magebench.ts';
import speech from '../../leaderboards/speech-iq.ts';
import physical from '../../leaderboards/physicalai-ood.ts';

test('public Gradio tables preserve task paths instead of relying on component ids', () => {
  const config = { components: [
    { id: 7, type: 'tabitem', props: { label: 'Test' } },
    { id: 99, type: 'dataframe', props: { value: { headers: ['Energy\n MAE'], data: [[0]] } } },
  ], layout: { children: [{ id: 7, children: [{ id: 99 }] }] } };
  assert.deepEqual(gradioTables(config), [{ path: ['Test'], headers: ['Energy MAE'], data: [[0]] }]);
  assert.throws(() => gradioTables({ ...config, components: [] }), /No public/);
});

test('scores reject missing cells and paper links do not change a model name', () => {
  for (const value of [null, '', '0', NaN, Infinity]) assert.throws(() => numeric(value));
  assert.equal(numeric(0), 0);
  assert.equal(modelText('<a href="https://example.com">UMA-M</a> <a title="Read paper" href="https://example.com">📕</a>'), 'UMA-M');
});

function file(task: string, values: [number, number][]): BigBenchScoreFile {
  return { task: { task_name: task }, model: { model_family: 'PaLM', model_name: '535b' }, scores: values.map(([shots, score]) => ({ subtask_description: task, number_of_shots: shots, score_dict: { normalized_aggregate_score: score } })) };
}
test('BIG-bench Lite averages only complete shot configurations and excludes subtask entries', () => {
  const a = file('a', [[0, -10], [1, 80]]), b = file('b', [[0, 30]]);
  a.scores.push({ subtask_description: 'a/subtask', number_of_shots: 0, score_dict: { normalized_aggregate_score: 999 } });
  const rows = liteRows([a, b], ['a', 'b']);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].score, 10);
  assert.equal(rows[0].setting, '0-shot');
  assert.throws(() => liteRows([a], ['a', 'b']), /every task/);
  assert.throws(() => liteRows([a, a], ['a', 'b']), /every task/);
  b.model.model_name = '8b';
  assert.throws(() => liteRows([a, b], ['a', 'b']), /model mismatch/);
});

test('MageBench imports full WebUI scores and keeps game rewards out of the headline', async t => {
  const row = { Name: 'MageBench', BaseModel: 'GPT-4o', State: 'Checked', Subset: 'all', 'Env.': 'WebUI', 'Target-research': 'Model-Eval-Global', Score: 40.02, Link: 'https://arxiv.org/abs/2412.04531' };
  const data = [row, { ...row, Score: 99, Subset: 'mini' }, { ...row, 'Env.': 'Sokoban', Score: 47.46 }, { ...row, BaseModel: 'Idle Baseline', Score: 0 }];
  t.mock.method(globalThis, 'fetch', async () => new Response(data.map(r => JSON.stringify(r)).join('\n')));
  const rows = await magebench.fetch();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].score, 40.02);
  assert.equal(rows[0].metrics?.sokobanGlobal, 47.46);
  assert.match(rows[0].model, /snapshot unspecified/);
});

test('SpeechIQ preserves cascaded systems as blends and preserves negative part scores', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Model Type,Setup,Remember,Understand,Apply,Speech IQ\nAgentic,Whisper + Qwen,-0.1,0.2,0.3,104\n'));
  const rows = await speech.fetch();
  assert.deepEqual(rows[0].models, ['Whisper', 'Qwen']);
  assert.equal(rows[0].metrics?.remember, -0.1);
});

test('PhysicalAI selects generation track and excludes the gold-label reference', async t => {
  const value = { headers: ['Rank', 'Model', 'Organization', 'top1_score', 'avgk_score', 'topk_score', 'Coverage', 'Submitted'], data: [
    ['1', 'System A', 'Org', 0.7, 0.6, 0.8, '100.0%', '2026-10-31'],
    ['gold ref', 'Gold', 'Org', 1, 1, 1, '100.0%', '2026-10-31'],
  ] };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ components: [{ id: 55, type: 'dataframe', props: { value } }], layout: { children: [{ id: 55 }] } }));
  const rows = await physical.fetch();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].score, 0.7);
  assert.equal(rows[0].metrics?.coverage, 100);
});

test('FAIRChem keeps validation, S2EF, and IS2RE apart', async t => {
  const { fairchemRows } = await import('./fairchem.ts');
  const headers = ['Model', 'Organization', 'Energy Conserving', 'Total Energy Model', 'Training Set', 'Energy MAE [meV]', 'Submission date'];
  const value = (score: number) => ({ headers, data: [['TestModel', 'Lab', true, true, 'OC20-All', score, '2026-01-01']] });
  const config = { components: [
    { id: 1, type: 'tabitem', props: { label: 'Average' } },
    { id: 2, type: 'dataframe', props: { value: { ...value(999), headers: [...headers, 'Forces MAE [meV/Å]'] } } },
    { id: 3, type: 'dataframe', props: { value: value(123) } },
  ], layout: { children: [{ id: 1, children: [{ id: 2 }, { id: 3 }] }] } };
  t.mock.method(globalThis, 'fetch', async () => Response.json(config));
  const rows = await fairchemRows('oc20');
  assert.equal(rows[0].score, 123);
  assert.match(rows[0].setting!, /total energy/);
});

test('Nous imports the detailed evaluation heading when introductory prose conflicts', async t => {
  const func = (await import('../../leaderboards/func-calling-eval.ts')).default;
  const json = (await import('../../leaderboards/json-mode-eval.ts')).default;
  const card = 'The introduction reports 90%.\n## Function Calling Accuracy: 91%\n## JSON Mode Accuracy: 84%\nhttps://huggingface.co/datasets/NousResearch/func-calling-eval\nhttps://huggingface.co/datasets/NousResearch/json-mode-eval';
  t.mock.method(globalThis, 'fetch', async () => new Response(card));
  assert.equal((await func.fetch())[0].score, 91);
  assert.equal((await json.fetch())[0].score, 84);
});
