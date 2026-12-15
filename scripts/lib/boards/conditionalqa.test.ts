import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conditionalRows } from '../../leaderboards/conditionalqa.ts';
const r = (values: (string | number)[]) => '<tr>' + values.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
const html =
  '<table>' +
  r(['', 'Model', 'Code', 'Conditional Questions', 'All Questions']) +
  r(['Answers', 'w. conditions', 'Answers', 'w. conditions']) +
  r(Array(4).fill(['EM', 'F<sub>1</sub>']).flat()) +
  ['FiD', 'A', 'B', 'C', 'D']
    .map((m) => r(['3<br>Oct 10, 2021', m + '<br/>FAIR', '', 45.2, 49.7, 4.7, 5.8, 44.4, 50.8, 35, 40.6]))
    .join('') +
  '<tr></tr></table>';
test('ConditionalQA uses all-question F1 with conditions and joins only matching paper rows', () => {
  const rows = conditionalRows(html);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].score, 40.6);
  assert.equal(rows[0].date, '2021-10-10');
  assert.equal(rows[0].model, 'FiD');
  assert.equal(rows[0].metrics?.yesNoConditionsF1, 48);
  assert.equal(rows[1].metrics?.conditionalConditionsF1, 5.8);
  assert.equal(rows[1].metrics?.yesNoConditionsF1, undefined);
  assert.equal(conditionalRows(html.replace('45.2', '45.1'))[0].metrics?.yesNoConditionsF1, undefined);
});
test('ConditionalQA rejects changed headers, duplicate entries and incomplete rates', () => {
  for (const k of ['w. conditions', 'Oct 10, 2021', '40.6', '<td>35</td>'])
    assert.throws(() => conditionalRows(html.replace(k, '')));
  assert.throws(() => conditionalRows(html.replace('A<br/>', 'FiD<br/>')));
  assert.throws(() => conditionalRows(html.replace('40.6', '406')));
});
