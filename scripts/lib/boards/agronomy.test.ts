import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agronomyRows } from './agronomy.ts';

const header = '| Model Name | Overall Score | Access | Date Tested | Price ($/Mtok) | ';
const groups = 'Community Questions Fbn | Crop Management | Image Disease | Image Pest | Image Weed | Nutrient Management | Pest Management | Soil And Water | V1 Benchmark Questions |';
const weights = '**Core text, 10%** **Label Facts, 20%** **Extension Numbers, 25%** **Image Identification, 15%** **Field Photos, 30%**';
const lines = (n: number, line: (i: number) => string) => Array.from({ length: n }, (_, i) => line(i)).join('\n');
const fbn = header + groups + '\n' + lines(110, i =>
  '| text' + i + ' | 80% | Proprietary | 2026-10-16 | N/A | 80% | 81% | N/A | N/A | N/A | 83% | 78% | 75% | 82% | (340/425)');
const v3 = header + 'Image Input |\n' + lines(140, i =>
  '| model' + i + ' | 45.67% | Unknown | 2026-12-01 | $0.1234 | ' + (i ? 'Yes | (900/1597)' : 'No | (600/1028)')) + '\n\n' + weights;

test('Agronomy keeps the earlier text score, with missing image results and prices left blank', () => {
  const [row] = agronomyRows(fbn, 'fbn');
  assert.equal(row.score, 80);
  assert.equal(row.open, false);
  assert.equal(row.metrics?.['Crop Management'], 81);
  assert.equal(row.metrics?.['Image Weed'], undefined);
  assert.equal(row.metrics?.usdPerMillionTokens, undefined);
  assert.equal(agronomyRows(fbn.replace('N/A | N/A | N/A | 83%', '10% | 0% | 80% | 83%'), 'fbn')[0].metrics?.['Image Pest'], 0);
});

test('Agronomy v3 keeps weighted scores separate from raw counts and records image input', () => {
  const [text, vision] = agronomyRows(v3.replace('model0', 'openai/gpt-6.2-astra-pro'), 'v3');
  assert.equal(text.score, 45.67);
  assert.equal(text.setting, 'pro');
  assert.equal(text.open, undefined);
  assert.deepEqual(text.metrics, { correct: 600, asked: 1028, usdPerMillionTokens: 0.1234, imageInput: 0 });
  assert.deepEqual(vision.metrics, { correct: 900, asked: 1597, usdPerMillionTokens: 0.1234, imageInput: 1 });
});

test('Agronomy rejects mixed editions, changed weights, broken rows and ambiguous tables', () => {
  assert.throws(() => agronomyRows(v3, 'fbn'));
  assert.throws(() => agronomyRows(fbn, 'v3'));
  assert.throws(() => agronomyRows(fbn.replace('340/425', '339/425'), 'fbn'));
  assert.throws(() => agronomyRows(fbn.replace('Crop Management', 'Image Disease'), 'fbn'));
  for (const [from, to] of [
    ['45.67%', '101%'], ['2026-12-01', '2026-10-16'], ['600/1028', '600/1597'], ['900/1597', '1600/1597'],
    ['model1 ', 'model0 '], ['No |', 'Maybe |'], ['$0.1234', 'free'], ['Core text, 10%', 'Core text, 20%'],
  ]) assert.throws(() => agronomyRows(v3.replace(from, to), 'v3'));
  assert.throws(() => agronomyRows(v3 + '\n' + v3, 'v3'));
  assert.throws(() => agronomyRows(v3.replace(/^\| model139 .+$/m, ''), 'v3'));
});
