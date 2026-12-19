import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/frontier-ee-bench.ts';

const heading = '<tr><th>Model</th><th colspan="2">Pass@1</th>' +
  '<th>Cost per trial ($)<span> Mean API spend per trial in US dollars, over all 10 tasks.</span></th></tr>';
const row = (i: number) => '<tr><td class="new-css"><b>Model ' + i +
  '</b> <span>high</span></td><td>36.7%</td><td><div></div></td><td>$4.44</td></tr>';
const point = (i: number) => '<title>Model ' + i +
  ': $4.44 per run, 11/30 passed (37%, 95% interval 28–53%)' +
  (i === 1 ? ', on the Pareto frontier' : '') + '</title>';
const ids = [1, 2, 3, 4, 5];
const table = '<table>' + heading + ids.map(row).join('') + '<tfoot><tr><td>Note</td></tr></tfoot></table>';
const page = 'As of 17 November 2026' + table + '<svg>' + ids.toReversed().map(point).join('') + '</svg>';

test('FrontierEE reads visible cells regardless of CSS and matches chart details by model', async t => {
  let body = page;
  t.mock.method(globalThis, 'fetch', async () => new Response(body));
  const expected = ids.map(i => ({ model: 'Model ' + i, setting: 'high', score: 36.7, cost: 4.44,
    date: '2026-11-17', trials: 3, low: 28, high: 53, metrics: { passed: 11, runs: 30 } }));
  assert.deepEqual(await board.fetch(), expected);
  body = page.replaceAll(' class="new-css"', '').replaceAll('–', '-') + '<script>' + page + '</script>';
  assert.deepEqual(await board.fetch(), expected);
});

test('FrontierEE rejects changes in scope, missing measurements and conflicting chart points', async t => {
  let body = page;
  t.mock.method(globalThis, 'fetch', async () => new Response(body));
  for (body of [
    page.replace('As of', 'Until'), page.replace('17 November', '31 November'), page + 'As of 16 November 2026',
    page + table, page.replace('10 tasks', '9 tasks'), page.replace('Pass@1', 'Pass@2'),
    page.replace('high', 'low'), page.replace('36.7%', ''), page.replace('36.7%', '0%'),
    page.replace('$4.44', '$4.45'), page.replaceAll('$4.44', '$0.00'),
    page.replace('11/30', '11/31'), page.replace('11/30', '10/30'), page.replace('37%,', '36%,'),
    page.replace('28–53', '40–53'), page.replace('28–53', '28–103'),
    page.replace(point(1), ''), page + point(1), page + point(6),
    page.replace(row(5), '').replace(point(5), ''), page.replace(row(1), row(2)),
  ]) {
    assert.notEqual(body, page);
    await assert.rejects(board.fetch(), /FrontierEE Bench/);
  }
});
