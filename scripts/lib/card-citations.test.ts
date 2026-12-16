import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citationsByBenchmark, citationRows, reportAdditions, reportedCount } from '../../src/lib/card-citations.ts';
import type { Card } from '../../src/lib/types.ts';

const report: Card = {
  id: 'original', model: 'same-model', lab: 'issuer', date: '2026-01-01',
  results: [
    { benchmark: 'a', score: 0, unit: '%', measure: 'left', section: 'capabilities' },
    { benchmark: 'b', score: null, unit: '%', as_written: 'Chart only' },
    { benchmark: 'a', score: 64, unit: '%', measure: 'right', as_written: '64%' },
  ],
};
const update: Card = {
  ...report, id: 'addendum', date: '2026-02-01',
  results: [{ benchmark: 'a', score: null, unit: '%' }, { benchmark: 'a', score: 27, unit: '%', measure: 'left' }],
};

test('a document cites each benchmark once and keeps nonadjacent measures together', () => {
  const byId = citationsByBenchmark([report]);
  assert.deepEqual(byId.get('a'), [{ card: report, results: [report.results[0], report.results[2]] }]);
  assert.deepEqual(byId.get('b'), [{ card: report, results: [report.results[1]] }]);
  assert.equal(byId.size, 2);
  assert.equal(citationsByBenchmark([]).size, 0);
});

test('separate documents for one model remain chronological and detail rows preserve measure order', () => {
  const cites = citationsByBenchmark([report, update]).get('a')!;
  assert.deepEqual(citationRows(cites).map(({ card, result }) => [card.id, result.score]), [
    ['addendum', null], ['addendum', 27], ['original', 0], ['original', 64],
  ]);
  assert.deepEqual(cites.map((c) => c.card.id), ['original', 'addendum']);
  assert.equal(report.results.length, 3);
});

test('zero counts as a reported score and a mention alone does not', () => {
  const byId = citationsByBenchmark([report, update]);
  assert.equal(reportedCount(byId.get('a')!), 3);
  assert.equal(reportedCount(byId.get('b')!), 0);
  assert.equal(reportedCount([]), 0);
});

test('a shared benchmark keeps its full breakdown but adds no new benchmark', () => {
  const headline = { benchmark: 'a', score: 70, unit: '%' };
  const { shown, extraIds } = reportAdditions([headline], report.results);
  assert.deepEqual(shown, report.results);
  assert.deepEqual([...extraIds], ['b']);
  assert.deepEqual(reportAdditions(report.results, [headline]), { shown: [headline], extraIds: new Set() });
});

test('repeated headlines stay folded and a new benchmark counts once across measures', () => {
  const launch = [report.results[1]];
  const { shown, extraIds } = reportAdditions(launch, report.results);
  assert.deepEqual(shown, [report.results[0], report.results[2]]);
  assert.deepEqual([...extraIds], ['a']);
});
