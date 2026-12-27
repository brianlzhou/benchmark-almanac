import assert from 'node:assert/strict';
import { test } from 'node:test';
import hle from '../leaderboards/humanitys-last-exam.ts';
import fortress from '../leaderboards/fortress.ts';
import calibration from '../leaderboards/hle-calibration.ts';
import { scaleEntryDay, scaleRows } from './scale.ts';
import { validCalendarDay } from './score-precision.ts';

const entry = { model: 'o3 (high) (April 2025)', score: 13.2, createdAt: '2025-04-10T23:57:00-07:00' };

test('keep the calendar day in the publisher timestamp without assigning an evaluation date', () => {
  assert.equal(scaleEntryDay(entry), '2025-04-10');
  assert.equal(scaleEntryDay({ ...entry, createdAt: '2024-02-29' }), '2024-02-29');
  assert.equal(scaleRows([entry])[0].date, undefined);
  for (const createdAt of [undefined, '', '2025-02-29', '2025-01', '2025-04-01?', '2025-04-12T99:00Z']) {
    assert.throws(() => scaleEntryDay({ ...entry, createdAt }), /creation date/);
  }
  assert.equal(validCalendarDay('2024-02-29'), true);
  for (const value of [null, 20250410, ['2025-04-10'], '2025-02-29', '2026-04-31', entry.createdAt])
    assert.equal(validCalendarDay(value), false);
});

test('HLE and FORTRESS keep the entry creation day with the score and interval', async t => {
  const payload = JSON.stringify({ entries: [
    { ...entry, confidenceInterval_upper: 1, calibrationError: 42, contaminationMessage: 'ORS score: 4.6' },
    { ...entry, deprecated: true, createdAt: undefined },
  ] });
  t.mock.method(globalThis, 'fetch', async () => new Response('self.__next_f.push([1,' + JSON.stringify(payload) + '])'));
  for (const board of [hle, fortress]) {
    const rows = await board.fetch();
    assert.equal(rows.length, 1);
    const [r] = rows;
    assert.equal(r.sourceCreated, '2025-04-10');
    assert.equal(r.date, undefined);
    assert.equal(r.reportedRelease, undefined);
    assert.equal(r.score, 13.2);
    assert.equal(r.low, 12.2);
    assert.equal(r.high, 14.2);
    if (board === hle) {
      assert.equal(r.setting, 'high');
      assert.equal(r.metrics?.calibration, 42);
    } else assert.equal(r.metrics?.ors, 4.6);
  }
});

test('the month on the HLE calibration model label supplies no run day', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(
    '<table><tr><th>Model</th><th>Accuracy (%) — Higher is better</th><th>Confidence</th><th>Error</th></tr>' +
    '<tr><td>o1 (December 2024)</td><td>8</td><td>93</td><td>83</td></tr></table>'));
  const rows = await calibration.fetch();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].model, 'o1');
  assert.equal(rows[0].date, undefined);
  assert.equal(rows[0].score, 83);
  assert.deepEqual(rows[0].metrics, { accuracy: 8, confidence: 93 });
});
