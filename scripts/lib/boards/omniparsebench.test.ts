import { test } from 'node:test';
import assert from 'node:assert/strict';
import { omniRows } from '../../leaderboards/omniparsebench.ts';

const header = [
  '| parser | weights | parameters | headline | text | tables | layout | USD / 1,000 pages | refused pages |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
].join('\n');
const md = [
  '## All rows', 'Scores use omni-parse-bench 1.10.6 (release notes).', '', header,
  '| First † | closed | — | 95.5 | 93.1 | 96.9 | 96.4 | $49.91 ‡ | 8 |',
  '| Second * | closed | — | 92.2 | 90.9 | 95.2 | 90.3 | ≈$37.08 | 0 |',
  ...Array.from({ length: 40 }, (_, i) => '| Parser ' + i + ' | open | 400M | 85.0 | 80.2 | 90.1 | 89.0 | — | — |'),
  '', '### Pending regrade', '', header, '| Old § | open | 5.17B | 87.1 | 82.7 | 84.9 | 93.8 | — | — |',
  '', '### No layout output (no headline)', '| parser | text | tables |', '| Other | 91.0 | 90.0 |',
].join('\n');

test('Omni Parse Bench keeps one grader, prices per page and actual refusal counts', () => {
  const { rows, version } = omniRows(md);
  assert.equal(version, '1.10.6');
  assert.equal(rows.length, 42);
  assert.equal(rows[0].model, 'First');
  assert.equal(rows[0].cost, 49.91 / 1000);
  assert.deepEqual(rows[0].metrics, { text: 93.1, tables: 96.9, layout: 96.4, refusals: 8 });
  assert.equal(rows[1].cost, 37.08 / 1000);
  assert.equal(rows[1].metrics?.refusals, 0);
  assert.equal(rows[2].metrics?.refusals, undefined);
  assert.equal(rows[2].params, 0.4);
  assert.equal(rows[2].cost, undefined);
});

test('Omni Parse Bench rejects changed or mixed grading scopes and malformed rows', () => {
  for (const [from, to] of [
    ['### Pending regrade', ''], ['First †', 'First §'], ['Parser 2 ', 'Parser 1 '], ['refused pages', 'refusals'],
    ['95.5', '101.0'], ['$49.91', 'unknown'], ['8 |', '8.2 |'], ['1.10.6', 'unknown'],
  ]) assert.throws(() => omniRows(md.replace(from, to)), from);
  assert.throws(() => omniRows(md + '\n' + md));
  assert.throws(() => omniRows(md.replace(/^\| Parser 39 .+$/m, '')));
});
