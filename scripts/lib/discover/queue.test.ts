import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDiscoveryWrite, checkQueue, finiteScore } from './queue.ts';

const today = '2026-12-23';
const observation = { key: 'item', first: '2026-12-01', last: today, url: '/item', score: 5 };
const source = { source: 'Lab', url: '/post', kind: 'lab-post' };
const model = { ...observation, name: 'Model', sources: [source] };
const models = { updated: today, seen: { boards: ['item'] }, items: [model], dismissed: [] };
const dismissed = { key: 'out', name: 'Old model', date: today, reason: 'Duplicate' };
const candidate = { ...observation, name: 'Test', title: 'Test title', feeds: [], curated: [source], registries: [],
  stageA: 5, general: true, niche: false, decision: 'watch' };
const paper = { ...observation, arxiv: '2601.12345', title: 'A paper', source: 'Papers', benchmark: 'test' };
const benchmarks = { updated: today, seen: {}, items: [candidate], papers: [paper] };
const audit = { ...observation, title: 'Review', source: 'Post', benchmarks: ['test'], problems: [] };
const audits = { updated: today, items: [audit], dismissed: [] };

test('a full write requires a successful reader, even if no promises fulfilled', () => {
  assert.throws(() => checkDiscoveryWrite(today, false, 0, ['models', models]), /No successful/);
  assert.throws(() => checkDiscoveryWrite(today, false, 0, ['benchmarks', benchmarks], ['audits', audits]), /No successful/);
  checkDiscoveryWrite(today, false, 1, ['benchmarks', benchmarks], ['audits', audits]);
  checkDiscoveryWrite(today, true, 0, ['models', models]);
  checkDiscoveryWrite(today, true, 0, ['benchmarks', benchmarks], ['audits', audits]);
});

test('one invalid audit prevents the pair from passing validation', () => {
  for (const change of [{ score: Infinity }, { date: '2025-02-29' }, { source: null }, { problems: [1] }, { benchmarks: {} }]) {
    const bad = { ...audits, items: [{ ...audit, ...change }] };
    assert.throws(() => checkDiscoveryWrite(today, false, 1, ['benchmarks', benchmarks], ['audits', bad]), /Invalid audits/);
  }
});

test('empty queues and old observations are valid, with no minimum result count', () => {
  checkDiscoveryWrite(today, false, 1, ['benchmarks', { updated: today, seen: {}, items: [] }],
    ['audits', { ...audits, items: [] }], ['models', { ...models, items: [] }]);
  const old = { ...models, updated: '2024-02-29', items: [{ ...model, first: '2024-01-01', last: '2024-02-29' }] };
  checkQueue('models', old, today, true);
  assert.throws(() => checkQueue('models', old, today), /updated/);
  assert.throws(() => checkQueue('models', { ...old, updated: '2026-12-24' }, today, true), /updated/);
});

test('reject malformed calendar dates, reversed observations and timestamps outside the queue day', () => {
  for (const change of [{ first: '2026-02-30' }, { first: 'yesterday' }, { last: '2026-11-30' },
    { last: '2026-12-24' }, { last: '2026-12-22T00:00Z' }, { last: null }, { created: '2026-00-00' }]) {
    assert.throws(() => checkQueue('models', { ...models, items: [{ ...model, ...change }] }, today), /date/);
  }
  assert.throws(() => checkQueue('audits', { ...audits, updated: '2026-02-29' }, '2026-02-29'), /updated/);
});

test('a lab publication date must belong to a lab post and identify a calendar day', () => {
  const withSource = (s: object) => ({ ...models, items: [{ ...model, sources: [s] }] });
  checkQueue('models', withSource({ ...source, published: today }), today);
  for (const s of [{ ...source, published: '2026-02-30' }, { ...source, published: today, kind: 'boards' }]) {
    assert.throws(() => checkQueue('models', withSource(s), today), /lab publication date/);
  }
});

test('invalid computed scores cannot vanish in the admission filter', () => {
  assert.equal(finiteScore('benchmarks', 0), 0);
  for (const score of [NaN, -Infinity, Infinity]) assert.throws(() => finiteScore('models', score), /computed score/);
});

test('reject malformed structures and non-finite or missing scores before serialization', () => {
  for (const score of [null, '5', NaN, -Infinity, Infinity, undefined]) {
    assert.throws(() => checkQueue('models', { ...models, items: [{ ...model, score }] }, today), /score/);
  }
  for (const q of [null, [], { ...models, items: {} }, { ...models, items: [null] }, { ...models, dismissed: null }]) {
    assert.throws(() => checkQueue('models', q, today), /Invalid models/);
  }
  for (const sources of [null, [{}], [], [source, false], [{ ...source, kind: null }]]) {
    assert.throws(() => checkQueue('models', { ...models, items: [{ ...model, sources }] }, today), /sources/);
  }
  for (const change of [{ stageA: NaN }, { decision: 'other' }, { feeds: 1 }, { registries: [null] }, { curated: [[]] }]) {
    assert.throws(() => checkQueue('benchmarks', { ...benchmarks, items: [{ ...candidate, ...change }] }, today));
  }
});

test('reject malformed reader lists and invalid dated board history', () => {
  for (const seen of [undefined, [], new Map(), null, { feed: false }, { feed: ['name', 1] }]) {
    assert.throws(() => checkQueue('benchmarks', { ...benchmarks, seen }, today), /reader history/);
  }
  for (const pending of [['2026-12-32:a'], ['2026-12-24:a'], ['2026-12-01:a', '2026-12-02:a'], ['2026-12-02:']]) {
    assert.throws(() => checkQueue('models', { ...models, seen: { 'boards:pending': pending } }, today), /boards:pending/);
  }
});

test('check keys before mapping and prevent dismissed keys from returning to the output', () => {
  for (const key of ['', '  ', model.key, 1]) {
    const q = { ...models, items: [model, { ...model, key }] };
    assert.throws(() => checkQueue('models', q, today, true), /key/);
    assert.throws(() => checkQueue('models', q, today), /key/);
  }
  const q = { ...models, dismissed: [{ ...dismissed, key: model.key }] };
  checkQueue('models', q, today, true);
  assert.throws(() => checkQueue('models', q, today), /key/);
  for (const list of [[dismissed, dismissed], [null], [{ ...dismissed, date: '2026-02-30' }], [{ ...dismissed, reason: '' }]]) {
    assert.throws(() => checkQueue('models', { ...models, dismissed: list }, today), /dismissed/);
  }
});

test('pending papers have their own key and observation checks', () => {
  for (const papers of [null, {}, [paper, paper], [{ ...paper, first: '2026-02-29' }], [{ ...paper, benchmark: null }]]) {
    assert.throws(() => checkQueue('benchmarks', { ...benchmarks, papers }, today), /papers/);
  }
});
