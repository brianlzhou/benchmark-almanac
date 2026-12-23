import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from '../../first-seen.ts';

type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];

test('Orbia carries the same Camera entry through a rename and re-evaluation only on its project page', () => {
  const page = 'https://orbia-bench.github.io', project = 'https://drexubery.github.io/WorldCrafter/';
  const row = (old: boolean, link = project): Row => ['orbia', old ? 'WorldCrafter-Fast' : 'WorldCrafter', 'Camera',
    null, old ? 80.5 : 75.24, null, null, null, null, { link }];
  const snap = (others: Row[], feed = page) => snapshot({ boards: { orbia: { url: page, feed } }, rows: [], others }, []);
  const past = row(true), current = row(false), start = snap([past]);
  const ledger: Ledger = { about: '', since: '2026-11-08', updated: '2026-12-19', boards: {}, columns: [],
    rows: [['orbia', '~WorldCrafter-Fast', 'Camera', null, '2026-12-19']] };
  updateLedger(ledger, start, snap([current]), '2026-12-23');
  assert.deepEqual(ledger.rows[1], ['orbia', '~WorldCrafter', 'Camera', null, '2026-12-19']);
  for (const end of [snap([past, current]), snap([row(false, 'other')]), snap([current], 'other'), snap([current, current])])
    assert.deepEqual(newPosts(start, end, new Set()).rows, [rowKey('orbia', '~WorldCrafter', 'Camera', null)]);
});

test('DuelLab dates only the 29 new settings in the December 22 release, even below rank 100', () => {
  const board = 'duellab-gamebench-2', url = 'https://benchmarks.duellab.org/';
  const additions: Row[] = [];
  for (const [name, slug, levels] of [
    ['claude-opus-5-6', 'claude-opus-5-6', 'Low Medium XHigh'],
    ['claude-sonnet-5-6', 'claude-sonnet-5-6', 'Low Medium XHigh'],
    ['deepseek-v4-1-flash-1214', 'deepseek-deepseek-v4-1-flash-1214', 'High Max None'],
    ['gemini-helium', 'gemini-helium', 'Medium Minimal XHigh'],
    ['mistral-5-flash', 'mistralai-mistral-5-flash', 'High Low Max'],
    ['mistral-5-nano', 'mistralai-mistral-5-nano', 'High Low Max'],
    ['muse-ember-1-1', 'meta-muse-ember-1-1', 'Medium Minimal XHigh'],
    ['muse-glimmer-1-5', 'meta-muse-glimmer-1-5', 'Low Medium XHigh'],
    ['INTELLECT-4', 'prime-intellect-intellect-4', 'High Low Max'],
    ['Nex-IC', 'nex-agi-nex-ic', 'Enabled None'],
  ]) {
    for (const level of levels.split(' ')) additions.push([board, name, 'ranked; ' + level, null, 0, null, null, null, null,
      { link: url + 'model-' + slug }]);
  }
  const old = Array.from({ length: 364 }, (_, i): Row => [board, 'entry-' + i, null, null, 1]);
  const catalog = [...new Set(additions.slice(0, 24).map(r => r[1]))].map(id => ({ id }));
  const snap = (prior: Row[], next: Row[], feed = url) => snapshot({ boards: { [board]: { url, feed } },
    rows: next.slice(0, 24), others: [...prior, ...next.slice(24)] }, catalog);
  const start = snap(old.slice(0, 127), []), end = snap(old, additions);
  const expected = additions.map((r, i) => rowKey(board, (i < 24 ? '' : '~') + r[1], r[2], null));
  assert.deepEqual(newPosts(start, end, new Set()).rows, expected);
  assert.deepEqual(newPosts(start, end, new Set([expected[0]])).rows, expected.slice(1));
  const bad = structuredClone(additions);
  bad[0][9] = { link: url + 'other' };
  for (const changed of [snap(old, bad), snap(old, additions, 'other'), snap(old.slice(1), additions)]) {
    const result = newPosts(start, changed, new Set());
    assert.equal(result.mass.length, 1);
    assert.deepEqual(result.rows, []);
  }
});
