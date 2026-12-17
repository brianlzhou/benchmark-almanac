import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseDay, versionWindows } from '../../src/lib/scale.ts';

test('a hidden HLE variant does not end the original strip before Diamond', () => {
  const original = { released: '2025-01', firstScore: '2025-01-01' };
  const rolling = { released: '2025-10', firstScore: '2025-10-10' };
  const diamond = { released: '2026-09', firstScore: '2026-09-01' };
  const [first, last] = versionWindows([original, diamond]);
  assert.equal(first.until, '2026-09-01');
  assert.equal(first.until, last.release);
  assert.ok('2026-04-16' < first.until);
  assert.equal(last.until, '9999-12-31');
  const all = versionWindows([original, rolling, diamond]);
  assert.equal(all[0].until, '2025-10-01');
  assert.equal(all[1].until, first.until);
});

test('a late score leaves a gap and an undated version starts at its first score', () => {
  const windows = versionWindows([
    { released: '2024-01', firstScore: '2024-01-01' },
    { released: '2024-07-23', firstScore: '2024-09-10' },
    { firstScore: '2025-02-13' },
  ]);
  assert.equal(windows[0].until, '2024-07-23');
  assert.ok(windows[1].release < '2024-09-10');
  assert.equal(windows[1].until, '2025-02-13');
  assert.equal(windows[2].release, windows[1].until);
});

test('LiveBench editions released in the same month have distinct windows', () => {
  const dates = ['2026-10-14', '2026-10-25', '2026-11-06', '2026-12-16'];
  const windows = versionWindows(dates.map((released) => ({ released, firstScore: '2026-12-17' })));
  assert.deepEqual(windows.map(w => w.release), dates);
  assert.deepEqual(windows.map(w => w.until), [...dates.slice(1), '9999-12-31']);
  assert.ok(windows.every(w => w.release < w.until));
});

test('a partial date uses the first day of its known period', () => {
  assert.equal(releaseDay('2018'), '2018-01-01');
  assert.equal(releaseDay('2026-07'), '2026-07-01');
  assert.equal(releaseDay('2024-02-29'), '2024-02-29');
});
