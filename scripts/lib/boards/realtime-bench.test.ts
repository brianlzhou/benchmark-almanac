import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/realtime-bench.ts';

const tasks = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['task' + i, [0, 1, 1]]));
const configs = Object.fromEntries(Array.from({ length: 5 }, (_, i) => ['run' + i, { tasks, entry: { name: 'System ' + i } }]));
const payload = 'JSON.parse(' + String.fromCharCode(96) + JSON.stringify(configs) + String.fromCharCode(96) + ')';

test('Realtime-Bench requires a valid snapshot date next to the configurations', async (t) => {
  let prefix = 'd="2026-11-13",x=';
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    new Response(url === 'https://realtimeagents.org/' ? '/assets/index-test.js' : prefix + payload));
  const rows = await board.fetch();
  assert.equal(rows.length, 5);
  assert.ok(rows.every(r => r.date === '2026-11-13'));
  prefix = "d = '2026-11-13', configs = ";
  assert.deepEqual(await board.fetch(), rows);
  for (prefix of ['x=', 'd="2026-11-13",y=4,x=', 'd="2026-11-31",x=']) {
    await assert.rejects(board.fetch(), /snapshot date/);
  }
});
