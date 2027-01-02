// Tests for the script that finds out why a benchmark was missed: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forms, relatives } from '../trace-miss.ts';

const urls = ['https://robotdeploybench.org/', 'https://github.com/robotdeploybench/deploybench', 'https://huggingface.co/datasets/murobotics/deploybench-expert-dataset-v1'];

test('each link gives the form in which a source could name the benchmark', () => {
  const all = Object.fromEntries(forms('DeployBench', urls, 'Mu Robotics'));
  assert.equal(all['a newsletter that links its site'].url, urls[0]);
  assert.equal(all['a newsletter that links its repository'].repo, urls[1]);
  assert.equal(all['a dataset page on Hugging Face'].dataset, 'murobotics/deploybench-expert-dataset-v1');
  assert.ok(!('its paper' in all));
  assert.equal(Object.fromEntries(forms('X', ['https://arxiv.org/abs/2606.05238v2']))['its paper'].arxiv, '2606.05238');
  assert.equal(forms('X', []).length, 2);
});

test('records are related by a link or by a name without its qualifier', () => {
  const rows: Parameters<typeof relatives>[2] = [
    { id: 'deploybench', name: 'DeployBench', links: { paper: 'https://arxiv.org/abs/2606.05238' } },
    { id: 'deploybench-factory', name: 'DeployBench (Factory)', links: { site: 'https://www.robotdeploybench.org' } },
    { id: 'other', name: 'Other', evidence: ['https://github.com/robotdeploybench/deploybench.git'] },
  ];
  const rel = relatives('DeployBench', urls, rows, [{ name: 'DeployBench (old draft)' }, { name: 'Unrelated' }]);
  assert.deepEqual(rel.byLink.map((b) => b.id), ['deploybench-factory', 'other']);
  assert.deepEqual(rel.byName.map((b) => b.id), ['deploybench', 'deploybench-factory']);
  assert.deepEqual(rel.leftOut.map((r) => r.name), ['DeployBench (old draft)']);
});
