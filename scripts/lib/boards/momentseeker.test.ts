import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momentRows } from '../../leaderboards/momentseeker.ts';

function section(name: string, size: number) {
  const header = ['Method', '#Size', '#Frames', 'Global-level', 'Event-level', 'Object-level', 'Overall'];
  const subheader = ['R@1', 'mAP@5', 'R@1', 'mAP@5', 'R@1', 'mAP@5', 'R@1', 'mAP@5'];
  const tr = (xs: string[]) => '<tr>' + xs.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
  const sample = Array.from({ length: size }, (_, i) =>
    tr([name + i, '428M', '1', '0', '15', '24', '18', '0.5', '3', '9', '9.7']),
  );
  if (name === 'Generation') {
    sample.push(tr(['GPT-4o(2024-11-20)†', '-', '128', '5', '5', '6', '6', '7', '7', '6', '6']));
    sample.push(tr(['Eagle2.5', '8B', '256', '6', '3', '8', '4', '9', '5', '10', '6']));
  }
  return '<h3>' + name + '-based Methods</h3><table>' + tr(header) + tr(subheader) + sample.join('') + '</table>';
}
test('MomentSeeker ignores the dagger subset and prefers revised live evaluations', () => {
  const html = section('Retrieval', 6) + section('Generation', 7);
  const rows = momentRows(html);
  assert.equal(rows.length, 24);
  assert.deepEqual(
    rows.filter((x) => x.model.includes('GPT-4o')).map((x) => x.score),
    [18.2],
  );
  assert.deepEqual(
    rows.filter((x) => x.model.includes('Eagle')).map((x) => x.score),
    [10],
  );
  assert.equal(rows[0].params, 0.428);
  assert.equal(rows[0].metrics?.global, 0);
  assert.equal(rows[0].metrics?.map, 9.7);
});
test('MomentSeeker refuses incomplete tables, schema changes and bad numbers', () => {
  const html = section('Retrieval', 6) + section('Generation', 7);
  for (const invalid of [
    section('Retrieval', 5) + section('Generation', 7),
    html.replace('Object-level', 'Scene'),
    html.replace('0.5', '-'),
    html.replace('0.5', '101'),
    html.replace('Retrieval0', 'Retrieval1'),
  ])
    assert.throws(() => momentRows(invalid), /MomentSeeker/);
});
