import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelKey } from './models.ts';
import { pendingModelWatch } from './pending-models.ts';

type Input = Parameters<typeof pendingModelWatch>[0];
const release = 'Kimi K3.2 Flash', raw = release + ' (Max)';
const k = modelKey(release);
function input(name = release, printed = name): Input {
  const key = modelKey(name);
  return {
    updated: '2026-12-23',
    seen: { boards: [key], 'boards:pending': ['2026-12-22:' + key] },
    items: [], dismissed: [], aliases: {}, labels: [{ name: 'Kimi K3.1 Pro' }],
    categories: new Map([['one', 'coding'], ['two', 'coding']]),
    boards: { one: { retrieved: '2026-12-22' }, two: { retrieved: '2026-12-23' } },
    others: [['one', printed]], known: () => false,
  };
}
const count = (x: Input) => pendingModelWatch(x).review.length;

test('One signal stays separate from the queue, retaining raw settings only as evidence', () => {
  const x = input(release, raw);
  x.others = [...x.others, ['one', raw], ['one', release + ' (High)']];
  x.seen['boards:pending'] = ['2026-12-23:' + k, '2026-12-22:' + k];
  const snapshot = JSON.stringify(x);
  const watch = pendingModelWatch(x);
  assert.match(watch.purpose, /Manual review only/);
  assert.deepEqual(watch.review, [{ key: k, name: release, firstSeen: '2026-12-22', board: 'one',
    boardRead: '2026-12-22', printed: [release + ' (High)', raw] }]);
  assert.deepEqual(watch, pendingModelWatch(x));
  assert.equal(JSON.stringify(x), snapshot);
  assert.equal(count({ ...x, others: [...x.others, ['two', release]] }), 0);
});

test('A catalog match, board alias, existing review or dismissal suppresses the signal', () => {
  const x = input(release, raw);
  assert.equal(count({ ...x, known: name => name === release }), 0);
  assert.equal(count({ ...x, labels: [{ name: 'Kimi K3' }, { name: 'Kimi K3.2 Flash' }] }), 0);
  assert.equal(count({ ...x, aliases: { one: { [raw]: 'known' } } }), 0);
  assert.equal(count({ ...x, aliases: { two: { [raw]: 'known' } } }), 1);
  assert.equal(count({ ...x, items: [{ key: k, name: release }] }), 0);
  assert.equal(count({ ...x, dismissed: [{ key: k, name: release }] }), 0);
  assert.equal(count({ ...x, items: [{ key: modelKey(raw), name: raw }] }), 0);
  assert.equal(count({ ...x, aliases: { one: { [release + ' (High)']: 'known' } } }), 0);
});

test('Missing, expired, malformed and future observations cannot create a review', () => {
  const x = input();
  for (const values of [[], ['2026-12-19:' + k], ['2026-12-24:' + k], ['bad:' + k],
    ['2026-12-19:' + k, '2026-12-23:' + k], ['2026-12-22:' + k + ':bad']]) {
    assert.equal(count({ ...x, seen: { boards: [k], 'boards:pending': values } }), 0);
  }
  assert.equal(count({ ...x, seen: { 'boards:pending': ['2026-12-22:' + k] } }), 0);
  assert.equal(count({ ...x, others: [] }), 0);
  assert.throws(() => count({ ...x, updated: '2026-02-30' }));
  for (const change of [{ static: 'paper' as const }, { retrieved: '2026-12-18' }, { failed: { date: '2026-12-22', error: 'read failed' } }]) {
    assert.equal(count({ ...x, boards: { one: { ...x.boards.one, ...change } } }), 0);
  }
  for (const id of ['vibecodingbench', 'test-erp-benchmark', 'test-clinical-entries']) {
    assert.equal(count({ ...x, categories: new Map([[id, 'coding']]), boards: { [id]: x.boards.one }, others: [[id, release]] }), 0);
  }
  for (const cat of ['safety-alignment', 'cyber', 'bio-chem']) assert.equal(count({ ...x, categories: new Map([['one', cat]]) }), 0);
});

test('Family checks separate plausible versions from shortened labels, settings and submissions', () => {
  const f = input('Sakana Fugu Ultra v2');
  assert.equal(count({ ...f, labels: [{ name: 'Fugu Max v2', aliases: ['Sakana Fugu Max v2'] }] }), 1);
  const g = input('Grok Imagine 1.5');
  assert.equal(count({ ...g, labels: [{ name: 'Grok Imagine Video 1.5' }] }), 0);
  for (const name of ['Kimi K3.2 Flash 4-bit', 'Kimi K3.2 Flash NVFP4', 'Kimi K3.2 Flash-MXFP4', 'Kimi K3.2 Flash 30B',
    'Kimi K3.2 Flash 1214', 'Kimi K3.2 Flash submission', 'Kimi K3.2 Flash (new harness)',
    'vendor/Kimi K3.2 Flash', 'Unknown K3.2 Flash', 'Kimi K3.2 Flash:free']) {
    assert.equal(count(input(name)), 0, name);
  }
  const x = input();
  assert.equal(count({ ...x, others: [...x.others, ['one', 'Kimi K32 Flash']] }), 0);
  assert.equal(count({ ...x, others: [...x.others, ['one', release + ' ★']] }), 0);
});
