import assert from 'node:assert/strict';
import test from 'node:test';
import { workgradeRows } from '../../leaderboards/workgrade-v1.ts';

const suites = ['complex_finance', 'high_eq_cs', 'construction_estimating', 'ambiguous_ops'];
function csv() {
  const head = 'status,suite_id,model_id,display_name,bare_score,equipped_score,pass_at_1_pct,equipped_pass_at_1_pct,hard_gate_violation_pct,equipped_gate_violation_pct,cost_per_verified_win_usd,verified_at,equipped_verified_at,bare_thinking,equipped_thinking';
  const rows = Array.from({ length: 12 }, (_, i) => suites.map((k, j) =>
    ['measured', 'fieldeval_' + k, i ? 'id-' + i : 'gemini-4-carbon', 'name-' + i, j * 10, i ? j * 20 : '',
      75, i ? 100 : '', 10, i ? 0 : '', i ? '' : 0, '2026-12-10T16:04:00Z', i ? '2026-12-11T21:00:00Z' : '',
      'xhigh', i ? 'high' : ''].join(','))).flat();
  return [head, ...rows, 'untested_gap,fieldeval_complex_finance,untested,name-1'].join('\n');
}

test('Workgrade preserves four scores per measured setup, dates, zeros and absent costs', () => {
  const rows = workgradeRows(csv());
  assert.equal(rows.length, 23);
  assert.equal(rows[0].metrics?.costPerVerifiedWin, 0);
  assert.equal(rows[1].metrics?.costPerVerifiedWin, undefined);
  const partialCost = csv().replace('10,,0,2026', '10,,,2026');
  assert.equal(workgradeRows(partialCost)[0].metrics?.costPerVerifiedWin, undefined);
  assert.deepEqual(rows.slice(0, 3).map(r => [r.model, r.setting, r.score, r.date, r.metrics?.passAt1]), [
    ['name-0', 'without tools (xhigh)', 15, '2026-12-10', 75],
    ['name-1', 'without tools (xhigh)', 15, '2026-12-10', 75],
    ['name-1', 'with tools (high)', 30, '2026-12-11', 100],
  ]);
});

test('Workgrade rejects missing, duplicate or mixed configurations and malformed values', () => {
  const original = csv();
  for (const [from, to] of [['id-1,', 'id-2,'], ['name-1,', 'name-2,'], ['complex_finance', 'other'],
    ['0,0,75', '0,,75'], ['0,0,75', '101,0,75'], ['xhigh,high', 'low,high'], ['2026-12-10T', 'bad'],
    ['75,100', '75,NA'], ['75,100', '75,'], ['75,100', '0x10,100'], ['75,,10', '75,0,10'],
    ['measured,', 'untested_gap,']]) {
    assert.throws(() => workgradeRows(original.replace(from, to)));
  }
  assert.throws(() => workgradeRows(original + '\n' + original.split('\n')[1]));
  assert.throws(() => workgradeRows(original.split('\n').filter(r => !r.includes(',id-9,')).join('\n')));
});
