import assert from 'node:assert/strict';
import test from 'node:test';
import { harnessPrefix, indexParticipants } from '../../src/lib/measure-participants.ts';
import type { MeasureTable } from '../../src/lib/measure-tables.ts';

const source: MeasureTable = {
  key: 'part-a', title: 'Test', locator: 'Table 1', source: 'https://example.org/results', retrieved: '2026-12-19',
  condition: 'Fixed tools',
  columns: [{name: 'Rate', kind: 'score', better: 'higher', unit: '%', definition: 'Pass rate'}],
  rows: [
    { label: 'Codex', values: [90] },
    { label: 'Agent', model: 'base', harnessId: 'codex', productId: 'app', values: [0] },
    { label: 'Other', harnessId: 'other', values: [2] },
    { label: 'Agent', setting: 'High', harnessId: 'codex', values: [12] },
  ],
};

test('use the longest matching published harness name only on a linked row', () => {
  const codex = { name: 'Codex', aliases: ['Codex CLI'] };
  assert.equal(harnessPrefix('Codex CLI · 5–10%', codex), 'Codex CLI');
  assert.equal(harnessPrefix('Codex 0.163.0 (own)', codex), 'Codex');
  assert.equal(harnessPrefix('Codex', codex), 'Codex');
  assert.equal(harnessPrefix('CodexBench', codex), undefined);
  assert.equal(harnessPrefix('Other · Codex', codex), undefined);
  assert.equal(harnessPrefix('Codex CLI', undefined), undefined);
  assert.equal(harnessPrefix(undefined, codex), undefined);
});

test('task results link only explicit participants and retain original row positions', () => {
  const original = structuredClone(source);
  const { model, harness, product } = indexParticipants({ one: [source, { ...source, key: 'part-b' }], two: [source] });
  assert.deepEqual([...model.keys()], ['base']);
  assert.deepEqual(model.get('base')?.map(s => [s.benchmark, s.entries[0].anchor]), [
    ['one', 'measure-part-a-row-2'], ['one', 'measure-part-b-row-2'], ['two', 'measure-part-a-row-2'],
  ]);
  assert.deepEqual([...product.keys()], ['app']);
  assert.deepEqual([...harness.keys()], ['codex', 'other']);
  assert.deepEqual(harness.get('codex')?.map(study => [study.benchmark, ...study.entries.map(x => x.anchor)]), [
    ['one', 'measure-part-a-row-2', 'measure-part-a-row-4'],
    ['one', 'measure-part-b-row-2', 'measure-part-b-row-4'],
    ['two', 'measure-part-a-row-2', 'measure-part-a-row-4'],
  ]);
  assert.deepEqual(product.get('app')?.[0].entries, [{ row: source.rows[1], anchor: 'measure-part-a-row-2' }]);
  assert.deepEqual(source, original);
});

test('a model label, setting or name shared between registries cannot create a link', () => {
  const { model, harness, product } = indexParticipants({ one: [{ ...source, rows: [
    { label: 'app', setting: 'Codex', model: 'app', values: [1] },
    { label: 'Code', harnessId: 'app', values: [2] },
  ] }] });
  assert.deepEqual([...model.keys()], ['app']);
  assert.equal(model.get('app')?.[0].entries[0].anchor, 'measure-part-a-row-1');
  assert.equal(harness.get('app')?.[0].entries[0].anchor, 'measure-part-a-row-2');
  assert.equal(product.size, 0);
  assert.equal(harness.get('app')?.[0].entries.length, 1);
});
