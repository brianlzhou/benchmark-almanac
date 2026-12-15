import test from 'node:test';
import assert from 'node:assert/strict';
import { dutchColaRows, dutchColaTest } from '../../leaderboards/dutch-cola.ts';

const header =
  "Rank,Model,Open,Parameters,dutch_cola_failures,dutch_cola_scored,<a href='/dutch'>dutch_cola</a>,dbrd";
const run = '1,"<a>Example (val, zero-shot)</a>",✓,230000000,0,2560,-2.50 ± 1.00 / 44.00 ± 3.50,90 / 91';
const source = [header, run, '2,Other,✗,?,2,256,0 / 0,1 / 1', '3,Absent,✗,?,-,-,-,90 / 90'].join('\n');

test('Dutch CoLA reads the correct pair and keeps labels and both confidence intervals', () => {
  const rows = dutchColaRows('EuroEval data\n' + source);
  assert.deepEqual(rows, [
    {
      model: 'Example (val, zero-shot)',
      open: true,
      score: -2.5,
      low: -3.5,
      high: -1.5,
      params: 0.23,
      metrics: {
        macroF1: 44,
        scored: 2560,
        failedExamples: 0,
        ciLow: -3.5,
        ciHigh: -1.5,
        macroF1Low: 40.5,
        macroF1High: 47.5,
      },
    },
    { model: 'Other', open: false, score: 0, metrics: { macroF1: 0, scored: 256, failedExamples: 2 } },
  ]);
});

test('Dutch CoLA rejects a changed header, malformed numbers and duplicate reports', () => {
  for (const bad of [
    source.replace('Rank,', ''),
    source.replace('>dutch_cola<', '>other<'),
    source.replace('dbrd', 'dutch_cola'),
    source.replace('44.00', ''),
    source.replace('44.00', '144.00'),
    source.replace(' ± 3.50', ''),
    source.replace('2560', '?'),
    source.replace('0 / 0', '0 / '),
    source.replace('-2.50', '-102.50'),
    source + '\n' + run,
  ])
    assert.throws(() => dutchColaRows(bad));
});

test('Dutch CoLA separates both validation labels without changing the test runs', () => {
  const labels = ['A (val)', 'B (zero-shot, val)', 'C (zero-shot)', 'D'];
  const rows = labels.map((model) => ({ model, score: 5 }));
  assert.deepEqual(dutchColaTest(rows), rows.slice(2));
  assert.equal(rows.length, 4);
});
