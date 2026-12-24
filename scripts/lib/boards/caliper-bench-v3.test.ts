import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { caliperData } from '../../leaderboards/caliper-bench-v3.ts';
import { jsonAfter } from '../html.ts';

const key = 'internal_semantic_redundancy_mean';
const marker = 'const DATA = ';
const page = (value: string) => marker + '[{' + value + '}];';

test('Caliper substitutes only bare missing redundancy on DATA rows', () => {
  const text = 'brackets ]} and "internal_semantic_redundancy_mean": NaN, and a backslash \\';
  const src = marker + '[{"text":' + JSON.stringify(text) + ', "' + key + '": NaN},' +
    '{"' + key + '" :NaN, "cw_score_v3":0},{"' + key + '":0},{"' + key + '":null},{}];';
  assert.deepEqual(caliperData(src + ' const MORE = [NaN];'), [
    {text, [key]: null}, {[key]: null, cw_score_v3: 0}, {[key]: 0}, {[key]: null}, {},
  ]);
  assert.throws(() => jsonAfter(src, marker), SyntaxError);
});

test('Caliper still rejects malformed values, wrong fields and nested NaN', () => {
  for (const bad of ['NaNx', '-NaN', 'Infinity', '-Infinity', '1e999', '1e', '0/0', 'NaN()']) {
    assert.throws(() => caliperData(page('"' + key + '":' + bad)));
  }
  for (const bad of ['"cw_score_v3":NaN', '"other":NaN', '"x":{"' + key + '":NaN}', '"x":[NaN]']) {
    assert.throws(() => caliperData(page('"' + key + '": NaN,' + bad)));
  }
  assert.throws(() => caliperData(marker + '[{}'));
});

test('Caliper preserves CW, intervals, percentages and real zeros, and skips missing measurements', async t => {
  const cols = [{field: 'cw_score_v3'}, {field: key}, {field: 'wc_exceeded_mean', percent: true}];
  const entry = (value: string) => '{"display_name":"A","cw_score_v3":81,"cw_se_v3":2,"wc_exceeded_mean":0.4,"' + key + '":' + value + '}';
  const rows = [entry('NaN'), entry('NaN'), ...Array(901).fill(entry('0'))];
  let columns = JSON.stringify(cols);
  t.mock.method(globalThis, 'fetch', async () => new Response('>903 models · generated\nconst COLS = ' +
    columns + ';\n' + marker + '[' + rows.join(',') + '];'));
  const out = await board.fetch();
  assert.equal(out.length, 903);
  assert.deepEqual(out.slice(0, 2).map(r => r.metrics), [{wc_exceeded_mean: 40}, {wc_exceeded_mean: 40}]);
  assert.equal(out[2].metrics?.[key], 0);
  assert.deepEqual([out[0].score, out[0].low, out[0].high], [81, 79, 83]);
  rows[0] = entry('"NaN"');
  await assert.rejects(board.fetch(), /Invalid Caliper measurement/);
  rows.pop();
  await assert.rejects(board.fetch(), /row count/);
  columns = '[{"field":"cw_score_v3","' + key + '":NaN}]';
  await assert.rejects(board.fetch(), SyntaxError);
});
