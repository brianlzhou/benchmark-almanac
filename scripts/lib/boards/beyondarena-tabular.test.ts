import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/beyondarena-tabular.ts';

const header = ['Model', 'MethodClass', 'Hardware', 'Elo [⬆️]', 'Elo 95% CI', 'Score [⬆️]', 'Rank [⬇️]',
  'Harmonic Rank [⬇️]', 'Improvability (%) [⬇️]', 'Median Train Time (s/1K) [⬇️]',
  'Median Predict Time (s/1K) [⬇️]', 'Verified', 'Imputed (%) [⬇️]', 'Imputed', 'Commercial', 'FitsAtPredict', 'License', 'Organization'];
function csv(link: boolean) {
  return [header.join(','), ...Array.from({ length: 50 }, (_, i) => {
    const name = 'Example ' + (i > 1 ? i : 0) + (i === 1 ? ' (tuned + ensembled)' : ' (default)');
    const label = (link ? '[' + name + '](https://example.org/m)' : name) + (i ? '' : ' [15.49% IMPUTED]');
    return [label, 'model', 'GPU', 1440, '+52/-44', 0.738, 10.35, 2.29, 6.661, 33.72, 8.921, '✔️',
      i ? 0 : 15.49, i ? 'False' : 'True', 'False', 'False', 'MIT', 'Example'].join(',');
  })].join('\n');
}

test('BeyondArena joins linked and plain method names across all slices without merging variants', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => new Response(csv(++calls % 2 === 1)));
  const rows = await board.fetch();
  assert.equal(calls, 16);
  assert.equal(rows.length, 50);
  assert.deepEqual([rows[0].model, rows[0].setting, rows[1].model, rows[1].setting],
    ['Example 0', 'default, GPU, 15.49% imputed', 'Example 0', 'tuned + ensembled, GPU']);
  assert.deepEqual([rows[0].score, rows[0].low, rows[0].high, rows[0].metrics?.imputedPct], [1440, 1396, 1492, 15.49]);
  for (const slice of Object.keys(board.parts!)) assert.equal(rows[0].metrics?.[slice], 1440);
});

test('BeyondArena rejects incomplete links, duplicate identities, missing dimensions and inconsistent imputation', async t => {
  let data = '';
  t.mock.method(globalThis, 'fetch', async () => new Response(data));
  for (const [was, now] of [['https://', 'local:'], ['15.49% IMPUTED', '10% IMPUTED'], [' (default)', ''],
    [',GPU,', ',,'], ['[Example 2 (default)](https://example.org/m)', 'Example 0 (default)']]) {
    data = csv(true).replace(was, now);
    await assert.rejects(board.fetch(), /BeyondArena/);
  }
});
