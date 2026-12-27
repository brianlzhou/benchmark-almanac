import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const id = 'swe-arena';
const root = 'https://huggingface.co/datasets/SWE-Arena/leaderboard_data/';
const feed = root + 'resolve/main/model_arena.json';
const url = root + 'blob/main/model_arena.json';
const models = [{ id: 'o3-mini', released: '2025-01-31' }, { id: 'nvidia-nemotron-nano-9b-v2', released: '2025-08-18' }];
const old = snapshot({
  boards: { [id]: { url: 'https://swebencharena.com/', feed } },
  rows: [[id, 'o3-mini', null, null, 1002, '2025-01-31', null, null, { winRate: 100, cei: 1, pageRank: 0.06 }]],
  others: [[id, 'Nemotron Nano 9B V2', null, null, 998, null, null, null, { winRate: 0, cei: 0.3, pageRank: 0.03 }]],
}, models);
const extra = { bradleyTerry: 0, eigenvector: 0, modularity: 0 };
const high: Row = [id, 'o3-mini', 'high', null, 1002, '2025-01-31', null, null,
  { winRate: 100, cei: 1, pageRank: 0.06, rank: 1, ...extra }];
const nano: Row = [id, models[1].id, null, null, 998, '2025-08-18', null, null,
  { winRate: 0, cei: 0.3, pageRank: 0.03, rank: 9, ...extra }];
const snap = (rows: Row[], src = feed, page = url) => snapshot({ boards: { [id]: { url: page, feed: src } }, rows }, models);

test('SWE-Arena preserves first observations when the existing feed gains effort and provider labels', () => {
  const ledger: Ledger = { about: '', columns: [], boards: {}, since: '2026-11-08', updated: '2026-12-21', rows: [
    [id, 'o3-mini', null, null, '2026-12-20'], [id, '~Nemotron Nano 9B V2', null, null, '2026-12-21'],
  ] };
  const result = updateLedger(ledger, old, snap([high, nano]), '2026-12-27');
  assert.deepEqual(result.rows, []);
  assert.deepEqual(ledger.rows.slice(2), [
    [id, 'o3-mini', 'high', null, '2026-12-20'], [id, models[1].id, null, null, '2026-12-21'],
  ]);
});

test('another feed, page, score, statistic or a second setting cannot reuse the old date', () => {
  const posts = (cur: ReturnType<typeof snap>) => newPosts(old, cur, new Set<string>()).rows;
  const key = rowKey(id, 'o3-mini', 'high', null);
  assert.deepEqual(posts(snap([high], 'another feed')), [key]);
  assert.deepEqual(posts(snap([high], feed, url + '?new')), [key]);
  const changed = structuredClone(high);
  changed[4] = 999;
  assert.deepEqual(posts(snap([changed])), [key]);
  const other = structuredClone(nano);
  other[8] = { ...extra, winRate: 0, cei: 0.1, pageRank: 0.03, rank: 9 };
  assert.deepEqual(posts(snap([other])), [rowKey(id, models[1].id, null, null)]);
  const original = structuredClone(high);
  original[2] = null;
  assert.deepEqual(posts(snap([original, high])), [key]);
});
