import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import board, { cityNavRows } from '../../leaderboards/citynav.ts';
import { scoreValues } from '../score-precision.ts';

test('CityNav Table 2 preserves all 38 safe success rates, nine other measurements and six settings', () => {
  const rows = cityNavRows();
  assert.equal(board.static, 'paper');
  assert.equal(board.feed, 'https://arxiv.org/pdf/2612.38342v1');
  assert.equal(board.aliasesOnly, true);
  assert.equal(rows.length, 38);
  assert.equal(Object.keys(board.aliases!).length, 18);
  assert.equal(rows.filter(r => board.aliases![r.model]).length, 28);
  assert.deepEqual(rows.filter(r => !board.aliases![r.model]).map(r => r.model),
    ['CityWalker', 'MBRA', 'S2E-BC', 'X-NavDP', 'SocialNav', 'FlowPilot', 'DWA', 'ORCA', 'GLM-4-32B-0414', 'CoCo']);
  const groups = new Map<string, string[]>();
  for (const r of rows) {
    assert.equal(r.date, undefined);
    assert.equal(r.trials, undefined);
    assert.equal(r.link, board.feed + '#page=13');
    assert.deepEqual(Object.keys(r.metrics!), Object.keys(board.stats!));
    assert.deepEqual(scoreValues(r, true), { score: r.score, metrics: r.metrics, cost: null });
    groups.set(r.setting!, [...(groups.get(r.setting!) ?? []), r.model]);
  }
  assert.deepEqual([...groups.values()].map(a => a.length), [6, 2, 9, 10, 10, 1]);
  assert.deepEqual(groups.get('Vision and language agents · Direct'), groups.get('Vision and language agents · Plan'));
  assert.equal(new Set(rows.map(r => r.model + '/' + r.setting)).size, 38);
  assert.deepEqual(rows.filter(r => r.model === 'Qwen3.8-27B').map(r => r.score), [1.6, 16]);
  assert.equal(rows.find(r => r.model === 'SocialNav')!.score, 0);
  assert.equal(rows.at(-1)!.score, 33.6);
  assert.equal(rows.at(-1)!.metrics!.spl, 33.5);
  assert.equal(rows.at(-1)!.metrics!.ms, 69.69);
  // This covers all values in source order, including repeated and zero cells.
  const grid = rows.map(r => [r.model, r.setting, r.score, ...Object.values(r.metrics!)]);
  assert.equal(createHash('sha256').update(JSON.stringify(grid)).digest('hex'),
    '57b07aa3f09ca7db0e5a689f467aebc61b4ce598038c6a96845e789ffd72e7c7');
});

test('CityNav refuses changed PDF bytes before exposing transcribed scores', async t => {
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url);
    return new Response('%PDF-1.7\nchanged');
  });
  await assert.rejects(board.fetch(), /chart changed/);
  assert.deepEqual(calls, [board.feed]);
});
