import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from '../util.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

const studies = readJson<MeasureTables>(dataPath('measure-tables.json'))['vamos-index'];
const calculation = studies.find(t => t.key === 'index-calculation-2026-12-27')!;
const basket = studies.find(t => t.key === 'basket-2026-12-27')!;

test('the VAmoS calculation keeps the published index, decimal reliability and signed deductions', () => {
  assert.equal(calculation.rows.length, 8);
  assert.deepEqual(calculation.rows.map(r => r.values[0]), [293, 204, 139, 137, 119, 107, 77, 56]);
  assert.deepEqual(calculation.rows[0].values, [293, 382.4, 197.3, 516.3, 334.2, -17, -59.8, -13]);
  assert.deepEqual(calculation.rows[5].values.slice(-3), [-22.5, -21.6, -17.6]);
  assert.equal(calculation.rows.filter(r => r.values[5] === 0).length, 6);
  for (const { values } of calculation.rows) {
    const [index, reliability, debt, billing, banking, cost, interruption, latency] = values as number[];
    assert(cost <= 0 && interruption <= 0 && latency <= 0);
    // Veris rounds the four inputs separately and the index to the nearest point.
    assert(Math.abs(index - (reliability + cost + interruption + latency)) <= 0.7);
    assert(Math.abs(reliability - (0.188 * debt + 0.406 * billing + 0.406 * banking)) <= 0.101);
  }
});

test('the VAmoS reference basket covers three calls and keeps both GPT-Live teams together', () => {
  assert.deepEqual(basket.rows.map(r => [r.label, ...r.values]), [
    ['Gemini Live Duplex 1', 312, 1.67],
    ['GPT-Live 1.1', 266, 0.526],
    ['GPT-Live 1', 199, 0.576],
  ]);
  assert.equal(basket.columns[1].unit, 'USD');
  for (const table of [calculation, basket]) {
    const teams = table.rows.filter(r => r.label.startsWith('GPT-Live'));
    assert.equal(teams.length, 2);
    assert(teams.every(r => !r.model && r.setting === 'With GPT-5.6 Terra at medium effort'));
    assert.equal(table.rows.filter(r => !r.model).length, 2);
  }
});
