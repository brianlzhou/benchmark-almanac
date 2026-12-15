import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictaRows } from '../../leaderboards/predictaboard.ts';

function table(id: string, ...models: string[]) {
  const header = ['LLM', 'Predictive Method', 'Features', '0.8 PVR', '0.9 PVR', '0.95 PVR', 'Area under ARC'];
  return (
    '<div id="leaderboard-' +
    id +
    '"><table><tr>' +
    header.map((x) => '<th>' + x + '</th>').join('') +
    '<!--<th>Legacy</th>--></tr>' +
    models
      .map(
        (model, i) =>
          '<tr><td>' +
          model +
          '</td><td>LR</td><td>Features</td><td>0.45</td><td>0.18</td><td>0</td><td>0.' +
          (i + 1) +
          '</td><!--<td>Legacy</td>--></tr>',
      )
      .join('') +
    '</table></div>'
  );
}
test('PredictaBoard joins by model, method and features, preserving zero and missing values', () => {
  const source = table('ID', 'Atlas', 'Maple', 'Case') + table('OOD', 'Maple', 'Atlas');
  const rows = predictaRows(source);
  assert.deepEqual(
    rows.map((r) => [r.model, r.score, r.metrics?.bbh, r.metrics?.bbh95]),
    [
      ['Atlas', 0.1, 0.2, 0],
      ['Maple', 0.2, 0.1, 0],
      ['Case', 0.3, undefined, undefined],
    ],
  );
  for (const [a, b] of [
    ['0.45', '-'],
    ['0.45', '1.02'],
    ['0.18', '0.51'],
    ['0.9 PVR', 'PVR'],
    ['0.45', '0.13%'],
    ['LR', 'Dummy'],
    ['Features</td>', 'Other</td>'],
  ])
    assert.throws(() => predictaRows(source.replace(a, b)), /PredictaBoard/);
});
test('PredictaBoard rejects duplicate pairs, unpaired rows and omitted sections', () => {
  const main = table('ID', 'Atlas');
  for (const source of [
    main,
    main + table('OOD', 'New'),
    main + main + table('OOD', 'Atlas'),
    main + table('OOD', 'Atlas', 'Atlas'),
  ])
    assert.throws(() => predictaRows(source), /PredictaBoard/);
});
