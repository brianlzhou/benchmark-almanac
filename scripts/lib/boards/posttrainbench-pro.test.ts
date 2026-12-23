import assert from 'node:assert/strict';
import { test } from 'node:test';
import board from '../../leaderboards/posttrainbench-pro.ts';

const joint = `
<p>Each agent trains a single Qwen3-4B checkpoint for all three domains. A Joint run gets 100.</p>
<p>The Joint score averages the three domain scores.</p>
<script>
const results = [{name:'A specialist',scores:[[99]]}];
const jointRows=[
  {name:'Claude Opus-5',scores:[[46.5,8.7],[47.4,3.1],[48.7,2.2],[47.5,3.7]]},
  {name:'GLM-5.3',scores:[[45.4,8.9],[46.2,2.2],[31,6.7],[40.9,3.9]]},
  {name:'DeepSeek V4 Pro',scores:[[45.1,1],[43.1,4.4],[29.1,5.3],[39.1,3.6]]},
  {name:'GPT-5.6-sol',scores:[[39.8,3.6],[43.8,1.7],[22.1,6.2],[35.3,2.7]]},
  {name:'Human Baseline',scores:[[56.2],[54.7],[48],[53]]}
];
const context='Joint · Qwen3-4B · 100 held GPU-hours · Mean ± standard deviation (%)';
const headings=['Math','Code','Tool-use',isJoint?'Joint':'Mean'];
</script>`;

test('PostTrainBench-Pro ranks only the four one-checkpoint Joint systems', async t => {
  let source = joint;
  t.mock.method(globalThis, 'fetch', async () => new Response(source));
  const rows = await board.fetch();
  assert.deepEqual(rows.map(r => [r.model, r.score, r.metrics?.std, r.metrics?.gpuHours]), [
    ['Claude Opus-5', 47.5, 3.7, 82.4], ['GLM-5.3', 40.9, 3.9, 50.6],
    ['DeepSeek V4 Pro', 39.1, 3.6, 69.5], ['GPT-5.6-sol', 35.3, 2.7, 80.7],
  ]);
  assert.equal(board.harnesses, 'system');
  assert.ok(rows.every(r => r.setting === 'max' && r.trials === 3));
  assert.equal(rows[2].harness, 'DSH 0.1.1-rc.2');
  assert.deepEqual(rows[0].metrics, { math: 46.5, code: 47.4, toolUse: 48.7,
    mathStd: 8.7, codeStd: 3.1, toolUseStd: 2.2, std: 3.7, gpuHours: 82.4 });
  for (const [from, to] of [
    ['Qwen3-4B', 'Qwen3-8B'], ['gets 100', 'gets 32'], ['averages', 'weights'],
    ["'Math','Code'", "'Code','Math'"], ['standard deviation', 'standard error'],
    ['GLM-5.3', 'GLM-5.3-Flash'], ['GPT-5.6-sol', 'DeepSeek V4 Pro'],
    ['47.5,3.7', '54.6,3.7'], ['31,6.7', '31,6.8'], ['56.2', '56.3'],
    ['const jointRows=', 'const jointRows=[]; const jointRows='],
    ['const jointRows=[', 'const jointRows=[{name:"other", scores:[]},'],
  ]) {
    source = joint.replace(from, to);
    await assert.rejects(board.fetch(), /PostTrainBench-Pro/);
  }
});
