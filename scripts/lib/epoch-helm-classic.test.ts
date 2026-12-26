import test from 'node:test';
import assert from 'node:assert/strict';
import { classicModels, classicSource, retainClassic } from './epoch-helm-classic.ts';
import type { EpochRow } from './epoch-provenance.ts';

const common = { Source: 'Stanford HELM', Shots: '5', 'Source link': 'https://crfm.stanford.edu/helm/classic/latest/#/groups/gsm' };
const records = [
  ['recOJI8uhjSL51VhF', 'Llama 2 (7B)', 'Llama-2-70b-hf ', '0.133', '2023-07-18'],
  ['recXJZtKCyb4P4SVF', 'Llama 2 (70B)', 'Llama-2-70b-hf ', '0.484', '2023-07-18'],
  ['recC9RJ4GUYLfhNZC', 'code-davinci-002', 'code-davinci-002', '0.568', '2022-03-15'],
  ['reciGMGxgYhthpF6j', 'MPT-Instruct (30B)', 'mpt-30b-instruct', '0.344', '2023-06-22'],
  ['rece6CXnlwtcJqjXw', 'Falcon-Instruct (40B)', 'falcon-40b-instruct', '0.338', '2023-05-25'],
].map(([id, Name, version, EM, date]) => ({ ...common, id, Name, 'Model version': version, EM, 'Release date': date }));
const ids = ['llama-2-7b', 'llama-2-70b', 'code-davinci-002', 'mpt-30b-instruct', 'falcon-40b-instruct'];
const models = ids.map((id, i) => ({ id, released: records[i]['Release date'] }));
const resolve = (data: Record<string, string>[], catalog = models) =>
  classicModels('gsm8k', 'gsm8k_external.csv', 'EM', 1, data, catalog);

test('the two Llama sizes share a CSV version but have distinct HELM runs', () => {
  const other = { ...records[0], Source: 'Yi', id: 'elsewhere' };
  const mapped = resolve([...records.toReversed(), other]);
  assert.deepEqual(records.map(r => mapped?.get(r.id)), ids);
  assert.equal(mapped?.get(other.id), undefined);
  assert.equal(classicSource('gsm8k', other), false);
  assert.equal(classicSource('gsm8k', { ...records[0], Source: 'changed' }), true);
  for (const change of [
    { id: 'another' }, { Name: 'Llama 2 (70B)' }, { EM: '0.132' }, { Shots: '0' }, { 'Model version': 'Llama-2-7b' },
    { 'Release date': '' }, { 'Source link': 'elsewhere' }, { Source: 'another' }, { Notes: 'different' },
    { Harness: 'new' }, { Agent: 'new' }, { Scaffold: 'new' }, { Reasoning: 'higher' }, { 'Reasoning effort': 'low' },
  ]) assert.equal(resolve([{ ...records[0], ...change }, ...records.slice(1)]), undefined);
  for (const data of [records.slice(1), records.toSpliced(1, 1), [...records, records[2]],
    [...records, { ...records[0], id: 'another' }], [...records, { ...other, id: records[0].id }]])
    assert.equal(resolve(data), undefined);
  assert.equal(resolve(records, models.slice(1)), undefined);
  assert.equal(classicModels('gsm8k', 'other.csv', 'EM', 1, records, models), undefined);
  assert.equal(classicModels('gsm8k', 'gsm8k_external.csv', 'EM', 100, records, models), undefined);
});

test('BoolQ keeps MPT-Instruct separate from MPT base', () => {
  const r = { ...records[3], id: 'recn1pl2GKarqRqur', Score: '0.85', 'Source link': common['Source link'].replace('/gsm', '/boolq') };
  const mappings = classicModels('boolq', 'bool_q_external.csv', 'Score', 1, [r], models);
  assert.equal(mappings?.get(r.id), 'mpt-30b-instruct');
  assert.equal(classicModels('boolq', 'bool_q_external.csv', 'Score', 1, [{ ...r, Score: '0.704' }], models), undefined);
});

test('a refresh preserves every reviewed score, period, source and setting', () => {
  const old: EpochRow = ['gsm8k', 'llama-2-70b', null, null, 13.3, '2023-07-18', null, 'board', 'Stanford HELM'];
  const big: EpochRow = [...old];
  big[4] = 48.4;
  const small: EpochRow = [...old];
  small[1] = 'llama-2-7b';
  const next = [small, big];
  assert.ok(retainClassic([big, old], next));
  assert.ok(retainClassic(next, next.toReversed()));
  assert.ok(!retainClassic([big, old], [big]));
  assert.ok(!retainClassic(next, [...next, big]));
  assert.ok(!retainClassic([old, old], next));
  for (const changed of [old.with(1, 'other'), big.with(2, 'new'), big.with(4, 13.3), big.with(5, null), big.with(7, 'lab')])
    assert.ok(!retainClassic(next, [small, changed as EpochRow]));
});
