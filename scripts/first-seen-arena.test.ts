import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const id = 'lmarena-image-edit', model = 'seedream-4-0';
const page = { url: 'https://arena.ai/leaderboard',
  feed: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (subset image_edit, split latest, every category)' };
const view = (rows: Row[], source = page, others: Row[] = []) =>
  snapshot({ boards: { [id]: source }, rows, others }, [{ id: model }, { id: 'grok-imagine-image' }]);
const a: Row = [id, model, null, null, 1267.06, '2025-09-09', null, null,
  { votes: 208399, ciLow: 1260.1, 'cat:multi_image_edit': 1197.67 }, { run: '2026-12-16', low: 1260.1 }];
const b: Row = [id, model, null, null, 1209.42, '2025-09-09', null, null, { votes: 151393 }, { run: '2026-12-16' }];
function setting(row: Row, label: string): Row {
  return [row[0], row[1], label, row[3], ...row.slice(4)];
}
const x = setting(a, '2K'), y = setting(b, 'fal');
const original = view([a, b]);
const day = '2026-12-17';

test('Arena qualifiers preserve both observations without copying a shared first day', () => {
  const prior: Ledger = { about: '', since: '2026-11-01', updated: '2026-12-09', boards: {}, columns: [],
    rows: [[id, model, null, null, '2026-12-09']] };
  const saved = structuredClone(prior);
  const other = setting(a, 'high res, fal');
  assert.deepEqual(updateLedger(prior, view([a, other, b]), view([y, other, x]), day).rows, []);
  assert.deepEqual(prior, saved);
  assert.deepEqual(newPosts(original, view([x, y, other]), new Set()).rows, [rowKey(id, model, other[2], null)]);
});

test('a bare Arena entry must still match when only its companion gets a qualifier', () => {
  const grok = 'grok-imagine-image';
  const quality: Row = [id, grok, null, null, 1391.5, '2026-05-19', null, null, { votes: 37094 }, { run: '2026-05-19' }];
  const bare: Row = [id, grok, null, null, 1328.44, '2026-05-19', null, null, { votes: 967942 }, { run: '2026-12-16' }];
  const labeled = setting(quality, 'Quality, 20260519');
  const start = view([bare, quality]);
  assert.deepEqual(newPosts(start, view([labeled, bare]), new Set()).rows, []);
  for (const rows of [[labeled], [labeled, bare, bare], [labeled, quality], [setting(bare, labeled[2]!), quality]]) {
    assert.deepEqual(newPosts(start, view(rows), new Set()).rows, [rowKey(id, grok, labeled[2], null)]);
  }
});

test('changed feeds, ambiguous pairs and altered results still count as posts', () => {
  const count = (next: ReturnType<typeof view>, start = original) => newPosts(start, next, new Set()).rows.length;
  const complete = view([x, y]);
  for (const start of [view([a]), view([a, a]), view([a, b, a]), view([a], page, [b])]) assert.equal(count(complete, start), 2);
  for (const source of [{ ...page, url: page.url + '/another' }, { ...page, feed: page.feed + ' changed' }]) {
    assert.equal(count(view([x, y], source), view([a, b], source)), 2);
    assert.equal(count(complete, view([a, b], source)), 2);
  }
  for (const row of [setting(x, '4K'), setting(b, '2K')]) assert.equal(count(view([row, y])), 2);
  assert.equal(count(view([x])), 1);
  assert.equal(count(view([x, x, y])), 2);
  assert.equal(count(view([x, y, a])), 2);
  const harness = structuredClone(x);
  harness[3] = 'Other harness';
  assert.equal(count(view([harness, y])), 2);
  for (const [i, change] of [[4, 1267.07], [5, '2025-09-10'], [6, 0], [7, 1],
    [8, { votes: 208399, ciLow: 1260.1, 'cat:multi_image_edit': 1197.68 }],
    [9, { run: '2026-12-16', low: 1260.2 }], [9, { run: '2026-12-15', low: 1260.1 }]] as const) {
    const changed = structuredClone(x);
    changed[i] = change;
    assert.equal(count(view([changed, y])), 2);
  }
  for (const [i, value] of [[4, 1267.07], [8, { votes: 208398 }], [9, { run: '2026-12-15' }]] as const) {
    const changed = structuredClone(a);
    changed[i] = value;
    assert.equal(count(view([setting(changed, '2K'), y]), view([changed, b])), 2);
  }
});
