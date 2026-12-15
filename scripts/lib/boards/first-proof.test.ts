import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { aletheiaRows } from '../../leaderboards/first-proof.ts';
const fixture = `Aletheia tackles FirstProof autonomously
Aletheia solved 6 problems (2, 5, 7, 8, 9, 10) out of 10
best-of-2 run per problem
(correct/total)
P1 No Output
P2 Correct 4/4
P3 No Output
P4 No Output
P5 Correct 4/4
P6 No Output
P7 Correct 3/3
P8 Correct? 5/7
P9 Correct 4/4
P10 Correct 2/2
Table 1 | Summary of Aletheia
P1 Correct 7/7`;
test('Aletheia report preserves the two-model system and the disputed decision', () => {
  const rows = aletheiaRows(fixture);
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.equal(board.harnesses, 'system');
  assert.equal(board.host, 'Google DeepMind');
  assert.equal(row.harness, 'Aletheia');
  assert.equal(row.models?.length, 2);
  assert.equal(row.score, 6);
  assert.equal(row.metrics?.p8Yes, 5);
  assert.equal(row.metrics?.p8Total, 7);
  assert.equal(row.metrics?.p1, 0);
  assert.equal(row.metrics?.p8, 1);
  assert.equal(Object.keys(row.metrics ?? {}).length, 22);
});
test('Aletheia report rejects changed denominators, authorship and decisions', () => {
  for (const [a, b] of [
    ['P1 No Output', 'P1 Correct 2/2'],
    ['P2 Correct', 'P3 Correct'],
    ['P8 Correct? 5/7', 'P8 Correct? 7/7'],
    ['4/4', '2/5'],
    ['P9 Correct 4/4', ''],
    ['out of 10', 'out of 12'],
    ['Aletheia tackles', 'Another team tackles'],
  ])
    assert.throws(() => aletheiaRows(fixture.replace(a, b)));
});
