import test from 'node:test';
import assert from 'node:assert/strict';
import board, { augustRows } from '../../leaderboards/aec-geometric-bench-kamai.ts';

const participants = ['Kamai', 'Gemini 3.7 Flash', 'Gemini 3.1 Pro', 'Claude Opus 5', 'Claude Fable 5', 'GPT-5.6 Sol'];
const heading = '## Results on AEC-Geometric-Bench-';
const grid = (name: string, models: string[], value: string) => [
  heading + name,
  '| system | P | R | **F1** | wall px | area px | area inst |',
  '|---|---|---|---|---|---|---|',
  ...models.map(model => '| ' + model + ' | 0.000 | 0.125 | **' + value + '** | 0.111 | 0.250 | 1.000 |'),
].join('\n');
const full = grid('312', participants, '0.100');
const released = grid('15, the fifteen released sheets', [...participants].reverse(), '0.200');

test('August AEC identifies the full and released tables independently of order', () => {
  const results = augustRows(released + '\n\n' + full);
  assert.equal(results.length, 6);
  assert.equal(results[0].score, 0.1);
  assert.equal(results[0].metrics?.precision, 0);
  assert.equal(results[0].metrics?.releasedF1, 0.2);
  assert.equal(results.at(-1)?.metrics?.instance, 1);
});

test('August AEC rejects missing or duplicate tables, changed identifiers, invalid units and digest drift', async t => {
  const doc = full + '\n\n' + released;
  for (const changed of [full, doc + '\n' + released, doc.replace('312', '311'), doc.replace('Kamai', 'Gemini 3.1 Pro'),
    doc.replace('GPT-5.6 Sol', 'GPT-6.1 Sol'), doc.replace('wall px', 'walls'), doc.replace('0.125', ''),
    doc.replace('0.100', '10.00'), doc.replace('0.100', '1.001')])
    assert.throws(() => augustRows(changed), /AEC/);
  t.mock.method(globalThis, 'fetch', async () => new Response(doc));
  await assert.rejects(board.fetch(), /August AEC release/);
});
