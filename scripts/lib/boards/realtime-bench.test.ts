import { test } from 'node:test';
import assert from 'node:assert/strict';
import board from '../../leaderboards/realtime-bench.ts';

const tasks = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['task' + i, [0, 1, 1]]));
const configs = Array.from({ length: 22 }, (_, i) => ['run' + i, { tasks, entry: { name: 'System ' + i } }]);
const literal = (n = 22) => 'JSON.parse(' + String.fromCharCode(96) +
  JSON.stringify(Object.fromEntries(configs.slice(0, n))) + String.fromCharCode(96) + ')';

test('Realtime-Bench uses the date bound to the configurations even after a variable rename', async (t) => {
  const payload = literal();
  let js = 'd="2026-11-13",x=' + payload + ',o={retrieved:d,configurations:x}';
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    new Response(url === 'https://realtimeagents.org/leaderboard/?version=1.0' ? '<script src="/assets/index-test.js"></script>' : js));
  const rows = await board.fetch();
  assert.equal(rows.length, 22);
  assert.ok(rows.every(r => r.date === '2026-11-13'));
  js = "d = '2026-11-13', configs = " + payload + ', table = { retrieved: d, configurations: configs }';
  assert.deepEqual(await board.fetch(), rows);
  for (const prefix of ['x=', 'd="2026-11-13",y=4,x=', 'd="2026-11-31",x=', 'd="2099-01-01",x=']) {
    js = prefix + payload + ',o={retrieved:d,configurations:x}';
    await assert.rejects(board.fetch(), /snapshot date/);
  }
  for (const suffix of ['{retrieved:other,configurations:x}', '{retrieved:d,configurations:y}',
    '{configurations:x},e="2026-12-16",u={updated:e,entries:[]}']) {
    js = 'd="2026-11-13",x=' + payload + ',o=' + suffix;
    await assert.rejects(board.fetch(), /snapshot date/);
  }
  js = 'd="2026-11-13",x=' + literal(21) + ',o={retrieved:d,configurations:x}';
  await assert.rejects(board.fetch(), /only 21/);
  js = 'd="2026-11-13",x=' + payload + ',o={retrieved:d,configurations:x},y=' + payload;
  await assert.rejects(board.fetch(), /Multiple/);
});
