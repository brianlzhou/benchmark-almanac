import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { multiscalarBoard, multiscalarRows } from './multiscalar-eii.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { makeResolver } from '../models.ts';

const fields = JSON.parse(readFileSync(new URL('multiscalar-eii.fixture.json', import.meta.url), 'utf8'));
const suite = ['eii', 'auction', 'bargain', 'treasury'] as const;
type Key = typeof suite[number];

// Only aggregate tables and chart values. Reconstruct enough markup to exercise the real parsers offline.
function page(key: Key, data = fields[key]) {
  const suite = key === 'eii';
  const caption = (suite
    ? 'Version 1.0.0 Updated 17 December 2026 mean score over the six benchmarks 90% confidence intervals'
    : 'mean of its runs lowest to highest run') + ' 0 to 100 Higher is better.';
  const table = '<table>' + data.grid.map((r: string[]) => '<tr>' +
    r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  const bars = data.bars.map((s: string) => '<li data-row="true">' + s + '</li>').join('');
  const flight = JSON.stringify({ views: [{ key: 'cost', points: data.points }] }) +
    (suite ? JSON.stringify({ views: [{ key: 'tokens', points: data.tokens }], rows: data.parts,
        series: ['E-Commerce Bench', 'CoffeeBench', 'Bargain Bench', 'EconEvals pricing',
          'Auction-Bench', 'Treasury-Bench'].map(label => ({ label })) }) : '');
  return caption + (suite ? table + '<table></table><table></table>' : '<table></table>' + table) +
    bars + '<script>self.__next_f.push([1,' + JSON.stringify(flight) + '])</script>';
}
const index = multiscalarRows('eii', page('eii'));
const rows = (key: Key) => multiscalarRows(key, page(key), index);
test('Each native headline resolves to its original source participant and published score', () => {
  const resolve = makeResolver();
  const stored = JSON.parse(readFileSync(new URL('../../../data/measure-tables.json', import.meta.url), 'utf8')) as MeasureTables;
  for (const key of suite) {
    const board = multiscalarBoard(key);
    const current = rows(key);
    const source = stored[board.benchmark].find(t => t.key === (key === 'eii' ? 'multiscalar-v1' : 'multiscalar-eii-v1'))!;
    assert.equal(current.length, 15);
    assert.equal(new Set(current.map(r => resolve(r.model)?.id)).size, 15);
    for (const r of current) {
      const saved = source.rows.find(x => x.label === r.model)!;
      assert.equal(resolve(r.model)?.id, saved.model);
      assert.ok(Math.abs(r.score - saved.values[0]!) < 0.05001);
      assert.equal(r.cost, undefined);
      assert.equal(r.tokens, undefined);
      assert.equal(r.date, undefined);
      assert.equal(key === 'eii' ? r.low : r.metrics!.worstRun, saved.values[1]);
      assert.equal(key === 'eii' ? r.high : r.metrics!.bestRun, saved.values[2]);
      if (key !== 'eii') assert.equal(r.low, undefined);
    }
    assert.match(board.terms, /Multiscalar Intelligence.*1\.0\.0.*creativecommons\.org/);
    assert.ok(board.terms.includes(board.url));
  }
});
test('Published chart precision, negative amounts and true zeros survive parsing', () => {
  assert.equal(index[0].score, 63.67);
  assert.equal(index[0].metrics!.outputTokensMillions, 94.8);
  assert.equal(index[0].metrics!.aggregateCostUsd, 2025.16);
  assert.equal(index[0].metrics!.auctionUsd, 18.91);
  assert.equal(index[0].metrics!.auction, 79.8);
  assert.deepEqual(rows('auction').slice(6, 8).map(r => r.score), [59.89, 59.87]);
  assert.equal(rows('auction').at(-1)!.metrics!.vsBotGbp, -81);
  assert.equal(rows('bargain')[0].metrics!.surplus, 72.3);
  assert.equal(rows('bargain')[0].score, 60.82);
  assert.equal(rows('treasury').at(-1)!.score, 0);
  assert.equal(rows('treasury').at(-1)!.metrics!.closingNetWorth, -19057);
});
test('Unexpected release, changed direction, market data, missing rows and changed participants fail closed', () => {
  const body = page('eii');
  for (const term of ['Version 1.0.0', 'Updated 17 December 2026', '90% confidence intervals', 'Higher is better.', 'E-Commerce Bench']) {
    assert.throws(() => multiscalarRows('eii', body.replace(term, 'changed')));
  }
  for (const key of suite) {
    const bad = structuredClone(fields[key]);
    bad.grid.pop();
    assert.throws(() => multiscalarRows(key, page(key, bad)));
    const changed = structuredClone(fields[key]);
    changed.points[0].y += 0.01;
    assert.throws(() => multiscalarRows(key, page(key, changed)));
    const renamed = structuredClone(fields[key]);
    renamed.points[0].name += ' Preview';
    assert.throws(() => multiscalarRows(key, page(key, renamed)));
  }
  const x = structuredClone(index);
  x[0].metrics!.auctionUsd += 1;
  assert.throws(() => multiscalarRows('auction', page('auction'), x));
  assert.throws(() => multiscalarRows('auction', page('auction').replace('−£81', '£81')));
});
