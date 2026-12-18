import assert from 'node:assert/strict';
import test from 'node:test';
import { eventPilotFeed, eventPilotResult, eventPilotRows } from './eventpilot.ts';

const cells = ['Example', 'RGB', '72.0', '71.0', '66.5', '49.9'];
const entry = {
  id: 'example', name: 'Example', input: 'RGB', group: 'general',
  clean: 72, realAdv: 71, degraded: 66.5, testAvg: 49.9, families: [60, 70, 50, 40, 0, 79.8],
};

test('EventPilot keeps the reported average even if rounded parts give a different result', () => {
  assert.equal((entry.families.reduce((x, y) => x + y) / 6).toFixed(1), '50.0');
  assert.deepEqual(eventPilotResult(cells, entry), {
    model: 'Example', setting: 'RGB', score: 49.9, metrics: {
      clean: 72, realAdv: 71, degraded: 66.5,
      motion2d: 60, state3d: 70, interaction: 50, traffic: 40, planning: 0, hardToSee: 79.8,
    },
  });
});

test('EventPilot rejects a changed identity, setting, condition or test result', () => {
  for (let i = 0; i < cells.length; i++) assert.throws(() => eventPilotResult(cells.with(i, '?'), entry), /EventPilot/);
  assert.throws(() => eventPilotResult(cells, undefined), /model/);
  assert.throws(() => eventPilotResult(cells, { ...entry, group: 'baseline' }), /model/);
  assert.throws(() => eventPilotResult(cells, { ...entry, families: entry.families.slice(1) }), /results/);
  for (const n of [NaN, Infinity, -1, 101, 49.91]) {
    assert.throws(() => eventPilotResult(cells, { ...entry, families: entry.families.with(0, n) }), /results/);
  }
  assert.throws(() => eventPilotResult(cells, { ...entry, families: entry.families.with(4, 10) }), /average/);
});

test('EventPilot stops on an unrelated page before loading any scripts', async () => {
  const reads: string[] = [];
  await assert.rejects(eventPilotRows(async url => {
    reads.push(url);
    return '<section id="leaderboard"><div component-url="https://unrelated.invalid/"></div></section>';
  }), /page/);
  assert.deepEqual(reads, [eventPilotFeed]);
});
