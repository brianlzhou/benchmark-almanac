import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const id = 'spreadsheetbench-2-verified';
const url = 'https://spreadsheetbench.github.io/leaderboard/?dataset=v2-verified';
const feed = 'https://spreadsheetbench.github.io/data/leaderboard-v2-verified.json';
const models = [{ id: 'tencent-hy4' }, { id: 'kimi-k3-1-pro' }];
const snap = (rows: Row[], src = feed) => snapshot({ boards: { [id]: { url, feed: src } }, rows }, models);

test('SpreadsheetBench carries the first day only for the reviewed effort labels and unchanged facts', () => {
  for (const [model, from, to, score, passed] of [
    ['tencent-hy4', 'medium', 'high · 2026-12-03', 48.58, 120],
    ['kimi-k3-1-pro', 'medium', 'high (medium requested)', 47.37, 117],
    ['kimi-k3-1-pro', 'medium · Google Sheets', 'high (medium requested) · Google Sheets', 41.7004, 103],
  ] as const) {
    const before: Row = [id, model, from, 'Claude Code', score, null, null, null, { passed }];
    const after: Row = [...before];
    after[2] = to;
    if (model === 'tencent-hy4') after[9] = { run: '2026-12-03' };
    const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-23', columns: [], boards: {},
      rows: [[id, model, from, 'Claude Code', '2026-12-17']] };
    assert.deepEqual(updateLedger(ledger, snap([before]), snap([after]), '2026-12-24').rows, []);
    assert.deepEqual(ledger.rows[1], [id, model, to, 'Claude Code', '2026-12-17']);
    const changed: Row = [...after];
    changed[8] = { passed, extra: 1 };
    const dated: Row = [...after];
    dated[9] = { run: '2026-12-04' };
    for (const next of [snap([changed]), snap([dated]), snap([after], 'another feed'), snap([before, after]), snap([after, after])])
      assert.deepEqual(newPosts(snap([before]), next, new Set()).rows, [rowKey(id, model, to, 'Claude Code')]);
  }
});
