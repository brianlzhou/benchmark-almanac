import test from 'node:test';
import assert from 'node:assert/strict';
import { rvRows } from '../../leaderboards/rv-bench.ts';
const header =
  '| # | Model | Size | MATH-Sp Acc | MATH-RV Acc | MATH-RV GA@5 | MATH-RV CR | MATH-RV OOR | LC-Sp Acc | LC-RV Acc | LC-RV GA@5 | LC-RV CR | LC-RV OOR | RV-Bench Acc |';
const line = (name: string) => '| 1 | ' + name + ' | 9B | 1 | **2** | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | **0.00** |';
const prefix =
  [
    '## RV-Bench Leaderboard',
    header,
    '|' + ':----:|'.repeat(14),
    ...Array.from({ length: 14 }, (_, i) => line('Model-' + i)),
  ].join('\n') + '\n';
test('RV-Bench gives priority to newly listed live models and preserves paper-only rows', () => {
  const out = rvRows(prefix + line('Llama-3.3-70B-It').replace('9B', '70B') + '\n## Citation\n| unrelated |');
  assert.equal(out.length, 32);
  const r = out[14];
  assert.equal(r.score, 0);
  assert.equal(r.params, 70);
  assert.equal(r.metrics?.math, 2);
  assert.equal(r.metrics?.leet, 7);
  assert.equal(r.link, undefined);
  assert.equal(out.find((x) => x.model === 'Qwen2.5-7B-Instruct')?.metrics?.numericalChange, -0.67);
  assert.ok(out[15].link?.includes('2501.11790v5'));
});
test('RV-Bench attaches diagnostics only to the matching run', () => {
  const source =
    prefix +
    '| 2 | DeepSeek-R1 | 671B | 100.00 | 92.52 | 85.22 | 88.70 | 6.09 | 80.00 | 72.17 | 52.17 | 57.39 | 5.22 | 82.35 |';
  assert.equal(rvRows(source)[14].metrics?.rvNumerical, 23.15);
  assert.equal(rvRows(source.replace('85.22', '85.23'))[14].metrics?.rvNumerical, undefined);
});
test('RV-Bench rejects changed columns, truncation, invalid values and duplicate methods', () => {
  const sample = prefix + line('Model-14');
  for (const s of [
    prefix,
    sample.replace('LC-Sp', 'LC-RV'),
    sample.replace('**2**', '-'),
    sample.replace('**2**', '101.0'),
    sample.replace('Model-14', 'Model-4'),
    sample.replace('9B', '9KB'),
    sample + '\n' + sample,
  ])
    assert.throws(() => rvRows(s), /RV-Bench/);
});
