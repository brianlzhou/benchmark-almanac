import assert from 'node:assert/strict';
import test from 'node:test';
import { twinEnvRows } from '../../leaderboards/twinenv-bench.ts';

const scopes = ['All 93 tasks', 'E1 System (18)', 'E2 Software Stack (24)', 'E3 Execution Context (21)', 'E4 Boundary (24)', 'E5 State (6)'];
const records = Array.from({ length: 9 }, (_, i) => scopes.map((scope, j) => ({
  model: 'Model ' + i, scope, target1: 50 + j, base1: 90, shift_drop: -40, exposed1: j === 5 ? null : 60,
  latent1: 44, pass_at_3: 72, pass_hat_3: 32, probe_pct: 100, cmds: 17, tokens_k: 12.4, time_s: 18.9, cost: 0.02,
}))).flat();
const page = (rows: unknown[]) => 'Open-93 Verified (K = 3)<script id="leaderboardData">' + JSON.stringify(rows) + '</script>';

test('TwinEnv joins every layer by model and scope without inventing a refusal setting', () => {
  const rows = twinEnvRows(page(records.slice().reverse()));
  assert.equal(rows.length, 9);
  const r = rows[0];
  assert.deepEqual([r.model, r.score, r.trials, r.cost, r.setting], ['Model 8', 50, 3, 0.02, undefined]);
  assert.deepEqual([r.metrics?.e1System, r.metrics?.e5State, r.metrics?.totalTokens], [51, 55, 12400]);
});

test('TwinEnv rejects a new protocol, missing and repeated layers and invalid totals', () => {
  const html = page(records);
  for (const [old, next] of [
    ['All 93 tasks', 'All 117 tasks'], ['K = 3', 'K = 5'], ['Open-93', 'Open-117'],
    ['E3 Execution Context (21)', 'E3 Execution Context (20)'], ['"target1":50', '"target1":null'],
    ['"shift_drop":-40', '"shift_drop":40'], ['"cost":0.02', '"cost":-1'], ['"tokens_k":12.4', '"tokens_k":"12"'],
  ]) assert.throws(() => twinEnvRows(html.replace(old, next)), /TwinEnv/);
  assert.throws(() => twinEnvRows(page(records.slice(1))), /Incomplete/);
  assert.throws(() => twinEnvRows(page(records.slice(6))), /Incomplete/);
  assert.throws(() => twinEnvRows(page([...records, records[2]])), /Duplicate/);
  assert.throws(() => twinEnvRows(page([{ ...records[0], accounting: 'refusal_zero' }, ...records.slice(1)])), /policy/);
});
