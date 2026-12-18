import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/lvomnibench.ts';

const parts = ['Low', 'Medium', 'High', 'Understanding', 'Perception', 'Inference', 'Logical'];
const row = (cells: (string | number)[]) => '<tr>' + cells.map(x => '<td>' + x + '</td>').join('') + '</tr>';
const first = ['#', 'Model', 'Modality'];
const grouped = row([...first, 'Difficulty', 'Task Type', 'Avg.']) + row(parts);
const flat = row([...first, ...parts, 'Avg.']);
const rows = Array.from({ length: 13 }, (_, i) =>
  row([i + 1, 'Model ' + i + '<!-- affiliation -->', 'A + V', '0%', 22, 33, 44, 55, 66, 100, '45.6%']));
const table = (header: string, body = rows) => '<table>' + header + body.join('') + '</table>';

test('LVOmniBench reads each task from the subheader and keeps the reported average', async t => {
  let page = table(grouped);
  t.mock.method(globalThis, 'fetch', async () => new Response(page));
  const result = await board.fetch();
  assert.equal(result.length, 13);
  assert.deepEqual(result[0], { model: 'Model 0', setting: 'A + V', score: 45.6, metrics: {
    Low: 0, Medium: 22, High: 33, Understanding: 44, Perception: 55, Inference: 66, Logical: 100,
  } });
  page = table(flat);
  assert.deepEqual(await board.fetch(), result);
});

test('LVOmniBench stops if the table loses rows, changes columns or contains an invalid score', async t => {
  let page = '';
  t.mock.method(globalThis, 'fetch', async () => new Response(page));
  for (page of [
    table(grouped.replace('Low', 'Easy')), table(flat, rows.slice(1)), table(flat, [...rows, rows[0]]),
    table(grouped) + table(flat), table(flat).replace('45.6%', '—'), table(grouped).replace('100', '101'),
  ]) await assert.rejects(board.fetch(), /LVOmniBench/);
});
