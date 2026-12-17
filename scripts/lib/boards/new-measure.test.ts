import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/new-measure-open-weight-index.ts';

const labels = Array.from({ length: 6 }, (_, i) =>
  `<circle aria-label="Model ${i}, Maker: score ${70 - i}, ${[4, 5, 9, 16, 17, 45][i]} billion parameters"></circle>`,
).join('');
const chart = `Open-weight model index
Up to 4B Tiny 4–16B Small 16–50B Medium
Model size vs score 6 models
<figure aria-label="Chart: model size vs score, one dot per model">${labels}</figure>
Capability 40 % Compression 20 % Fine-tuning 20 % Safety 20 %
We check four things. It should keep private data private.`;

test('New Measure reads all three sizes with or without the original header', async (t) => {
  let html = chart;
  t.mock.method(globalThis, 'fetch', async () => new Response(html));
  const rows = await board.fetch();
  assert.deepEqual(rows.map(r => r.setting), ['Tiny', 'Small', 'Small', 'Small', 'Medium', 'Medium']);
  html = 'v1 · 15 Dec 2026 6 Open models scored ' + chart;
  assert.deepEqual(await board.fetch(), rows);
  for (html of [
    'v2 · 20 Dec 2026 ' + chart,
    '7 Open models scored ' + chart,
    chart.replace('We check four things.', 'Two safety axes 50% each'),
    chart.replace('It should keep private data private.', ''),
    chart.replace('6 models', '7 models'),
    chart.replace('4–16B', '4–12B'),
    chart.replace('40 %', '50 %'),
    chart.replace('Model 4', 'Model 3'),
  ]) await assert.rejects(board.fetch(), /New Measure|Incomplete model/);
});
