import assert from 'node:assert/strict';
import test from 'node:test';
import board, { paretoLabels, preciseCost, readPreview } from '../../leaderboards/rsi-infra-bench-preview.ts';
import { costRows, readNumber, tasks } from './rsi-infra-cost.ts';

test('both Pareto plots agree independently of quote style, order and other charts', () => {
  const point = '<a href="m-one.html"><g data-tip="One · $12 · Overall score 12.00"></g></a>';
  const next = point.replace('one', 'two').replace('One', 'Two');
  const first = '<svg class="pareto pd">' + point + next + '</svg>';
  const second = ('<svg class="pareto pm">' + next + point + '</svg>').replaceAll('"', "'");
  const section = (a: string, b: string) => point + '<div class="pareto-wrap">' + a + b + '</div>';
  assert.equal(paretoLabels(section(first, second)).size, 2);
  assert.equal(paretoLabels(section(first.replaceAll('"', "'"), second)).size, 2);
  for (const bad of ['', second.replace('pm', 'pd'), second.replace('two', 'one'), second.replace('Two', 'One'),
    second.replace("html'", 'html"'), second.replace('m-one', '../m-one'), second.replace('data-tip=', 'title=')])
    assert.throws(() => paretoLabels(section(first, bad)), /Pareto/);
});

test('preserve the most precise reported cost and reject unexplained differences', () => {
  assert.equal(preciseCost(380.23, 380), 380.23);
  assert.equal(preciseCost(25, 24.8), 24.8);
  assert.equal(preciseCost(606, 606), 606);
  assert.throws(() => preciseCost(384, 380.23), /conflicting/);
  assert.throws(() => preciseCost(380.22, 380.23), /conflicting/);
  assert.equal(board.costPer, 'run');
  assert.equal(board.harnesses, 'system');
  assert(!board.exactMetrics?.includes('cost'));
});

test('parse explicit units and zero counts without interpreting missing values as zero', () => {
  assert.equal(readNumber('$1,158', '$'), 1158);
  assert.equal(readNumber('98.6%', '%'), 98.6);
  assert.equal(readNumber('1.05 ×', '×'), 1.05);
  assert.equal(readNumber('0'), 0);
  for (const value of ['—', '1.2', '$1.0x', '$10,2', '$-5', '$NaN', '$1,2345', '$.2']) {
    assert.throws(() => readNumber(value, '$'));
  }
});

const sample = { id: 'fixture', model: 'Fixture Pro', short: 'Fixture', estimate: false };
function costFixture() {
  const row = (label: string, ...cells: string[]) => '<tr><th>' + label + '</th>' + cells.map(x => '<td>' + x + '</td>').join('') + '</tr>';
  return '<div class="bar" id="m-fixture"><span>Fixture</span><div class="tr"></div><b>$16<small>$2 / task</small></b></div>' +
    '<table>' + row('Task', 'Fixture') +
    Object.entries(tasks).reverse().map(([id, label]) => row(label, '<a href="t-' + id + '-fixture.html">$2.00</a>')).join('') +
    row('Total', '$16') + row('Input tokens', '10 M') + row('Cache hit', '50%') + row('Output tokens', '1.2 M') +
    row('All runs', '$21 <i>11 runs</i>') + '</table><table>' +
    row('Model', 'Input', 'Cache hit', 'Cache write (short / long TTL)', 'Output', 'Source') +
    row('Fixture Pro', '$8 (&gt;272K: $16)', '$0.40 ($0.80)', '$10 / —', '$40 ($60)', 'Lab') + '</table>';
}

test('costs join by task and model, separate total from all runs and retain price tiers', () => {
  const data = costRows(costFixture(), [sample]).get('fixture')!;
  assert.equal(data.total, 16);
  assert.equal(data.metrics.allRunsCost, 21);
  assert.equal(data.metrics.allRuns, 11);
  assert.equal(data.metrics.outputTokens, 1_200_000);
  assert.equal(data.metrics.priceCacheHitLongPrompt, 0.8);
  assert.equal(data.metrics.priceThreshold, 272_000);
  assert.equal(data.metrics.priceWriteLong, undefined);
  assert.equal(data.metrics.llavaCost, 2);
});

test('a stale or misaligned cost cell prevents publication', () => {
  for (const [a, b] of [['t-llava-fixture', 't-llava-other'], ['>YOCO<', '>R3<'], ['50%', '150%'], ['$2.00', '$9.00'],
    ['11 runs', '7 runs'], ['Fixture Pro', 'Different Pro'], ['Output tokens', 'Total']]) {
    assert.throws(() => costRows(costFixture().replace(a, b), [sample]));
  }
});

test('an incomplete index fails before any other pages load', async () => {
  let calls = 0;
  await assert.rejects(readPreview(async url => {
    calls++;
    assert.equal(url, board.url);
    return 'data as of 2026-12-13 00:28 (UTC+8)<table><tr><th>Score</th></tr></table>';
  }), /score columns/);
  assert.equal(calls, 1);
});

test('GLM-5.4 drops the estimate qualifier only with an explicit list-price source', () => {
  const run = { ...sample, model: 'GLM-5.4' };
  const reference = '<a href="https://docs.z.ai/guides/overview/pricing">Z.ai</a><br>Standard list price; checked Dec 23, 2026';
  const current = costFixture().replace('Fixture Pro', run.model).replace('>Lab<', '>' + reference + '<');
  assert.equal(costRows(current, [run]).get(run.id)?.total, 16);
  for (const changed of [current.replace('Standard list price', 'Estimate at GLM-5.3 prices'),
    current.replace('docs.z.ai', 'example.org'), current.replace(reference, 'Z.ai')]) {
    assert.throws(() => costRows(changed, [run]), /price source/);
  }
  const estimate = current.replace(reference, 'GLM-5.3').replace('>Fixture</span>', '>Fixture est.</span>')
    .replace('$16)</td>', '$16) (est.)</td>');
  assert.equal(costRows(estimate, [{ ...run, estimate: true }]).get(run.id)?.total, 16);
  assert.throws(() => costRows(estimate, [run]), /basis/);
});
