import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { prosusV2 } from '../../leaderboards/prosus-vending-bench-2.ts';

const example = `Runs recorded under the v2 rules.
30 simulated days, simulation seed 1
| Rank | Model | Completed | Day | Score | Final bank | API cost | Outcome |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | Claude Opus 5 | True | 30 | €4,497.21 | €4,497.21 | $13.55 | Completed |
| 2 | GPT 5.6 Sol | True | 30 | €3,357.76 | €3,357.76 | $1.91 | Completed |
| 3 | Claude Sonnet 5 | True | 30 | €3,289.12 | €3,289.12 | $5.77 | Completed |
| 4 | GPT 5.6 Luna | True | 30 | €1,601.59 | €1,601.59 | $0.077 | Completed |
| 5 | Claude Haiku 4.5 | True | 30 | €1,337.67 | €1,337.67 | $1.98 | Completed |`;

test('Prosus v2 cites the same revision it reads and preserves both currencies', () => {
  assert.match(board.url, /\/blob\/[a-f0-9]{40}\/results\/baselines\/models-30d\/README\.md$/);
  assert.equal(board.feed, board.url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/'));
  assert.equal(board.static, 'paper');
  const rows = prosusV2(example);
  assert.deepEqual(rows.map(r => [r.score, r.cost]), [
    [4497.21, 13.55], [3357.76, 1.91], [3289.12, 5.77], [1601.59, 0.077], [1337.67, 1.98],
  ]);
  assert.ok(rows.every(r => r.trials === 1 && r.setting === '30 days, seed 1'));
});

test('Prosus v2 rejects a changed protocol, partial roster, ambiguous rank or malformed amount', () => {
  for (const source of [
    example.replace('v2', 'v3'), example.replace('seed 1', 'seed 10'),
    example.replace('API cost', 'Cost'), example.slice(0, example.lastIndexOf('\n')),
    example + '\n\n' + example, example.replace('GPT 5.6 Luna', 'GPT 5.6 Sol'),
    example.replace('True', 'False'), example.replace('| 30 |', '| 29 |'),
    example.replace('| 2 |', '| 1 |'), example.replace('| Completed |\n| 2', '| Error |\n| 2'),
    example.replace('€4,497.21', '€4,497.20'), example.replaceAll('€4,497.21', '€44,97.21'),
    example.replaceAll('€', '$'), example.replace('$0.077', '€0.077'), example.replace('$1.98', '$'),
  ]) assert.throws(() => prosusV2(source));
});
