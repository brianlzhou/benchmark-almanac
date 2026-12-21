import test from 'node:test';
import assert from 'node:assert/strict';
import { fastKernels } from '../../leaderboards/fastkernels.ts';
import { begin, observe, review } from '../feed-fields.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

const htmlRow = (cells: string[], tag = 'td') => '<tr>' + cells.map(c => '<' + tag + '>' + c + '</' + tag + '>').join('') + '</tr>';
const table = (header: string, body: string[]) =>
  '<table><thead>' + htmlRow(header.split('|'), 'th') + '</thead><tbody>' + body.join('') + '</tbody></table>';
const agents = ['AKO', 'KDA', 'Claude Code', 'Codex', 'Dr. Kernel'].flatMap(a => [[a, 'Independent'], [a, 'Sequential']]);
const main = table('Agent|Mode|Valid|Coverage|Correctness|Speedup|Score|Rank|As-is',
  [...agents, ['Unchanged baseline', '—']].map(([agent, mode], i) =>
    htmlRow([agent, mode, '11/11', '1.00', '0.88', '1.07&times;', '1.009', String(i + 1), '3/11'])));
const task = [
  ['gpt-oss', 'Claude Code Sequential', 'GSM8K accuracy', '1,319', '+0.65 (−0.10, +1.50)'],
  ['FLUX.1-dev', 'KDA Independent', 'CLIPScore', '200', '&minus;0.05 (&minus;0.11, +0.03)'],
  ['Qwen3-Next', 'Dr. Kernel Independent', 'GSM8K accuracy', '1,310', '-0.39 (-1.12, +0.20)'],
  ['YOLOv10n', 'Codex Sequential', 'COCO box AP', '5,000', '-0.02 (-0.15, +0.10)'],
].map(r => htmlRow(r));
const detail = '<details><summary>Downstream task scores at the 0.9 threshold</summary>' +
  table('Model|Deployment|Metric|Samples|Change (95% CI)', task) +
  '<p>Changes are relative to the unchanged baseline, with paired bootstrap intervals. Accuracy and box AP changes are in percentage points. Both gpt-oss runs used low reasoning effort.</p></details>';
const date = '2026-12-21';

test('FastKernels keeps the paired downstream changes on the exact deployments and separate from correctness', () => {
  const page = main + detail;
  const { rows, tables } = fastKernels(page, date);
  assert.equal(rows.length, 11);
  assert.ok(rows.every(r => r.score === 88 && r.low == null && r.high == null && r.trials == null));
  const named = rows.filter(r => Object.keys(r.metrics!).length > 3);
  assert.equal(named.length, 4);
  assert.deepEqual(named.find(r => r.model === 'Claude Code' && r.setting === 'Sequential')?.metrics,
    { coverage: 100, speedup: 1.07, compositeScore: 1.009, gptOssSamples: 1319, gptOssChange: 0.65, gptOssChangeLow: -0.1, gptOssChangeHigh: 1.5 });
  assert.equal(named.find(r => r.model === 'Dr. Kernel' && r.setting === 'Independent')?.metrics?.qwen3NextSamples, 1310);
  assert.equal(named.find(r => r.model === 'KDA' && r.setting === 'Independent')?.metrics?.flux1DevChange, -0.05);
  assert.equal(named.find(r => r.model === 'Codex' && r.setting === 'Sequential')?.metrics?.yoloV10nChangeLow, -0.15);
  checkMeasureTables(tables, new Set(['fastkernels']), new Set());
  const [points, clip] = tables.fastkernels;
  assert.deepEqual([points.rows.length, clip.rows.length], [3, 1]);
  assert.equal(points.columns[1].unit, 'percentage points');
  assert.equal(clip.columns[1].unit, 'CLIPScore');
  assert.deepEqual(clip.rows[0].values, [200, -0.05, -0.11, 0.03]);
  assert.ok(tables.fastkernels.every(t => t.descriptive && t.columns.every(c => c.better === null)));
  begin();
  observe('', page);
  const result = review(rows, undefined, new Set(['Agent']));
  assert.ok(result.fields.includes('Samples') && result.fields.includes('Change (95% CI)'));
  assert.deepEqual(result.flags, []);
});

test('FastKernels rejects shifted columns, scope changes, missing or ambiguous pairs and malformed intervals', () => {
  for (const altered of [
    '', detail + detail, '<template>' + detail + '</template>', detail.replace('0.9 threshold', '0.99 threshold'),
    detail.replace('are relative', 'are not relative'), detail.replace('paired bootstrap', 'unpaired bootstrap'), detail.replace('percentage points', 'percent'),
    detail.replace('95% CI', '90% CI'), detail.replace(task[0], ''), detail.replace(task[1], task[0]),
    detail.replace('Codex Sequential', 'Codex Independent'), detail.replace('CLIPScore', 'Accuracy'),
    detail.replace('1,319', '131,9'), detail.replace('1,319', '0'), detail.replace('1,319', '1,319.2'),
    detail.replace('&minus;0.05', '0.05'), detail.replace('+1.50', '+0.01'), detail.replace('+1.50', '+1.50%'),
    detail.replace('−0.10', '−120.00'), detail.replace('−0.10', '+0.90'), detail.replace('−0.10', '+1.50'),
  ]) assert.throws(() => fastKernels(main + altered, date), /FastKernels/);
  for (const altered of [main + main, main.replace('AKO', 'KDA'), main.replace('1.07&times;', '7%'),
    main.replace('0.88', 'missing'), main.replace('0.88', '1.50'), main.replace('Dr. Kernel</td><td>Independent', 'Dr.</td><td>Kernel Independent')]) {
    assert.throws(() => fastKernels(altered + detail, date), /FastKernels/);
  }
});
