import assert from 'node:assert/strict';
import test from 'node:test';
import dubesor from './leaderboards/dubesor-lichess-puzzle-rating.ts';
import { mizanRows, mizanSetting } from './leaderboards/mizan-persian-llm-leaderboard.ts';
import tinybird from './leaderboards/tinybird-ai-sql-benchmark.ts';
import type { LeaderboardRow } from './leaderboards/types.ts';
import { makeResolver } from './lib/models.ts';
import { checkBoardIdentities } from './lib/board-identities.ts';

function identities(id: string, rows: LeaderboardRow[]) {
  const resolve = makeResolver();
  return rows.map(r => [id, resolve(r.model)?.id ?? '~' + r.model, r.setting ?? null, r.harness ?? null, r.score] as const);
}

test('MIZAN keeps the Qwen effort, non-thinking run and FP8 label separate', async t => {
  const model = 'Qwen4-35B-A3B';
  const data = [[model, '❌'], [model + ' (low-reasoning)', '✅'], [model + '-FP8', '❌']];
  t.mock.method(globalThis, 'fetch', async () => new Response(data.map(([label, flag], i) =>
    JSON.stringify({ 'Model Name': label, thinking_method: flag, acc: 0.5, part: i / 4 })).join('\n')));
  const read = () => mizanRows('https://example.org/board', 'acc', { subscore: 'part' }, 100, 3);
  const result = await read();
  assert.deepEqual(result.map(r => [r.model, r.setting, r.score, r.metrics?.subscore]), [
    [model, 'Non-thinking', 50, 0], [model + ' (low-reasoning)', 'low reasoning', 50, 25],
    [model + '-FP8', 'Non-thinking', 50, 50],
  ]);
  const rows = identities('percor', result);
  assert.equal(rows[0][1], 'qwen4-35b-a3b');
  assert.equal(rows[1][1], rows[0][1]);
  assert.equal(checkBoardIdentities({ rows: [] }, { rows }), 0);
  data.push(data[1]);
  const repeated = identities('percor', await read());
  assert.throws(() => checkBoardIdentities({ rows }, { rows: repeated }), /1 to 2/);
  data[1][1] = '❌';
  await assert.rejects(read, /Conflicting MIZAN/);
  data[1][1] = '?';
  await assert.rejects(read, /Unknown MIZAN/);
});

test('MIZAN distinguishes the explicit effort spellings from the general thinking flag', () => {
  assert.equal(mizanSetting('Qwen4-35B-A3B (low-reasoning)', '✅', 'ifeval'), 'low reasoning');
  assert.equal(mizanSetting('gpt-5-mini-minimal-reasoning', '✔️'), 'minimal reasoning');
  assert.equal(mizanSetting('gpt-5-mini-minimal-reasoning', '✔️', 'ifeval'), 'minimal reasoning');
  assert.equal(mizanSetting('gpt-5-mini', '✔️', 'ifeval'), 'Thinking');
  assert.equal(mizanSetting('Muse-Glimmer-1.5-30B-low-reasoning', '✔️', 'ifeval'), 'low reasoning');
  assert.equal(mizanSetting('Muse-Glimmer-1.5-30B-high-reasoning', '✔️', 'ifeval'), 'high reasoning');
  assert.throws(() => mizanSetting('Muse-Glimmer-1.5-30B-high-reasoning', '❌', 'ifeval'), /Conflicting/);
  assert.equal(mizanSetting('deepseek-reasoner', '✔'), 'Thinking');
  assert.equal(mizanSetting('base', '✅'), 'Thinking');
  assert.equal(mizanSetting('base', '❌'), 'Non-thinking');
});

test('Tinybird keeps the moving Helium endpoint separate from the named model', async t => {
  const entries = ['gemini-helium-latest', 'gemini-helium', 'gemini-neon-latest'].map((model, i) =>
    ({ model, exactnessScore: i, score: 20, totalQueries: 50, avgTokens: 400 + i }));
  t.mock.method(globalThis, 'fetch', async () =>
    new Response('self.__next_f.push([1,' + JSON.stringify(JSON.stringify(entries)) + '])'));
  const result = await tinybird.fetch();
  const rows = identities(tinybird.benchmark, result);
  assert.deepEqual(rows.map(r => r[1]), ['~gemini-helium-latest (moving alias)', 'gemini-helium', '~gemini-neon-latest (moving alias)']);
  assert.deepEqual(result.map(r => [r.score, r.metrics?.exactness, r.trials, r.tokens]), [[20, 0, 50, 400], [20, 1, 50, 401], [20, 2, 50, 402]]);
  entries.push(entries[1]);
  const repeated = identities(tinybird.benchmark, await tinybird.fetch());
  assert.throws(() => checkBoardIdentities({ rows }, { rows: repeated }), /1 to 2/);
});

test('Dubesor preserves time controls, player effort and the prior name of a deprecated model', async t => {
  const player = ['gemini-helium', 'gemini-helium-low', 'muse-spark-1.3-contributor ˟',
    ...Array.from({ length: 66 }, (_, i) => 'fixture-' + i)];
  const fields = ['puzzle_id', 'player', 'suite', 'outcome', 'cost', 'completion_tokens',
    'time_ms', 'api_calls', 'plies_correct', 'plies_total', 'illegal', 'strikes', 'date'];
  const puzzles = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(i), [1000 + i, '']]));
  t.mock.method(globalThis, 'fetch', async () => {
    const rows = player.flatMap((_, index) => Array.from({ length: 100 }, (_, i) =>
      [i, index, 0, i % 2, null, index === 0 ? 2000 : 300, 100, 1, 1, 1, 0, 0, 0]));
    return Response.json({ puzzles: { fields, puzzles, dicts: { player, suite: ['v1'], date: ['2026-12-20'] }, rows } });
  });
  const result = await dubesor.fetch();
  const rows = identities(dubesor.benchmark, result.slice(0, 7));
  assert.equal(checkBoardIdentities({ rows: [] }, { rows }), 0);
  assert.ok(rows.every(r => r[1] === 'gemini-helium'));
  assert.deepEqual(rows.map(r => r[2]), ['Classical', 'Rapid', 'Blitz', 'Classical, low', 'Rapid, low', 'Blitz, low', 'Bullet, low']);
  assert.equal(result[0].score, result[3].score);
  assert.equal(result[0].metrics?.tokensPerCall, 2000);
  assert.equal(result[3].metrics?.tokensPerCall, 300);
  assert.equal(result[7].model, 'muse-spark-1.3-contributor');
  player.push('muse-spark-1.3-contributor');
  await assert.rejects(dubesor.fetch(), /Ambiguous deprecated/);
  player.splice(-2);
  await assert.rejects(dubesor.fetch(), /Missing rated chess models/);
});
