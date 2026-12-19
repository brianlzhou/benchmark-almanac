import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cliAggregates, cliTable } from './ale-cli.ts';
import { oroTable } from './oro-extra.ts';
import { valsTable } from './vals-science.ts';

const retrieved = '2026-12-18';
const resolve = (name: string) => name.toLowerCase();
const fields = ['(Overall)', 'Pass rate', 'Health & Medicine', 'Life Sciences', 'Computing & Math', 'Business & Finance',
  'Physical Sciences', 'Engineering', 'Education & Info', 'Transport & Safety', 'Legal', 'Other', 'Psychology & Neuro', 'Social Sciences'];
function aggregates() {
  return fields.map((benchmarkTaskName, i) => {
    const numericResult = { value: i === 1 ? 35 : .56789123, hasConfidenceInterval: false,
      hasUnevenConfidenceInterval: false, hasStandardDeviation: false };
    return {
      benchmarkTaskName, taskVersion: 1, taskVersionNullable: 1, hasTaskVersion: true, resultType: 'task',
      displayType: i === 1 ? 'rawPercentages' : 'percentages',
      result: {
        resultCase: 'numericResult', hasNumericResult: true, hasBooleanResult: false,
        hasNumericResultPublic: false, hasNumericResultPrivate: false, numericResult,
        numericResultNullable: { ...numericResult }, hasEvaluationDate: true,
        evaluationDate: i ? '2026-12-15T01:00:00Z' : '2026-12-14T23:58:15Z',
      },
    };
  });
}

test('ALE CLI preserves mixed units, full precision and the aggregate date range', () => {
  const { values, when } = cliAggregates(aggregates(), retrieved);
  assert.deepEqual(values, [.56789123, 35, ...Array(12).fill(.56789123)]);
  assert.equal(when, '2026-12-14 to 2026-12-15');
});

test('ALE CLI rejects scope changes, duplicate names, unit changes, inconsistent results and missing dates', () => {
  const edits: ((cells: ReturnType<typeof aggregates>) => void)[] = [
    a => { a.pop(); }, a => { a[3].benchmarkTaskName = 'Other'; }, a => { a[1].displayType = 'percentages'; },
    a => { a[0].taskVersion = 2; }, a => { a[0].result.numericResult.value = 0; },
    a => { a[1].result.hasEvaluationDate = false; }, a => { a[2].result.evaluationDate = '2027-01-01T00:00:00Z'; },
    a => { a[2].result.hasNumericResultPrivate = true; }, a => { a[2].result.numericResult.hasConfidenceInterval = true; },
  ];
  for (const edit of edits) {
    const cells = aggregates();
    edit(cells);
    assert.throws(() => cliAggregates(cells, retrieved), /Kaggle ALE CLI/);
  }
  const entry = { candidateClass: 'agent', agentSlug: 'a', agentName: 'CLI (A)', modelVersionName: 'A', harnessName: 'CLI',
    taskResults: [...aggregates(), ...Array(100).fill(aggregates()[0])] };
  assert.throws(() => cliTable(JSON.stringify({ rows: Array(19).fill(entry) }), retrieved, resolve), /100-task roster/);
  assert.throws(() => cliTable('{"rows":[]}', retrieved, resolve), /roster/);
});

const models = Array.from({ length: 18 }, (_, i) => ({
  name: 'Model ' + i, profitUsd: { all: 1200.2 }, costPerRunUsd: 1.75, runs: 54,
}));
const report = JSON.stringify({ board: { models } });
const point = (name: string, profit = '+$1,200', runs = 54) =>
  '<div aria-label="' + name + ', Profit ' + profit + ' per quarter, Inference $2 per run, ' + runs + ' runs"></div>';
const chart = '"dateModified":"2026-12-17" All models (20) Mean profit ($)' +
  models.slice(0, 9).map(m => point(m.name)).join('') + 'Mean profit ($)' +
  models.map(m => point(m.name)).join('') + point('GPT-6.3 Astra', '+$13,169', 37) + point('Muse Ember 1.1', '−$2,813');

test('ORO keeps the all-models chart separate and checks the precise report against rounded labels', () => {
  const table = oroTable(chart, report, retrieved, resolve);
  assert.deepEqual(table.rows.map(r => r.values), [[13169, 2, 37], [-2813, 2, 54]]);
  for (const bad of [chart + chart, chart.replace('2026-12-17', '2026-12-18'), chart.replace('37 runs', '0 runs'),
    chart.replace('Model 17', 'Model 16'), chart.replace('−$', '-$'), chart.replace('GPT-6.3 Astra', 'Another agent')]) {
    assert.throws(() => oroTable(bad, report, retrieved, resolve), /SMB Bench/);
  }
  for (const bad of [report.replace('1200.2', '1200.6'), report.replace('1.75', '1.4'), report.replace('54', '53')]) {
    assert.throws(() => oroTable(chart, bad, retrieved, resolve), /shared results/);
  }
});

const labels = ['Wonder', 'Muse Spark 1.3 Max', 'Ergo 1.0', 'Ergo 1.0 (12/11/26)', 'Beam 1.0',
  ...Array.from({ length: 47 }, (_, i) => 'System ' + i)];
const row = (values: string[]) => '<tr>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
const vals = '"dateModified":"2026-12-11" all 70 tasks from upstream v0.1.0 never re-ran a task that produced a graded result' +
  '<table>' + row(['Rank', 'Model', 'Harness', 'Score', 'Cost / Test', 'Tokens / Test', 'Duration / Test']) +
  labels.map((name, i) => row([String(i + 1), name, 'Mini-SWE-agent', '81.43%', i === 4 ? '-' : '$1.23', '17.00m', '1h02m03s'])).join('') +
  '</table>';

test('Vals keeps one missing cost, separates variants and checks task count, harness, date and units', () => {
  const { rows } = valsTable(vals, retrieved, resolve);
  assert.equal(rows.length, 52);
  assert.ok(rows.every(r => r.setting === 'Mini-SWE-agent' && r.harnessId === 'mini-swe-agent' && !r.productId));
  assert.deepEqual(rows[4].values, [81.43, null, 17, 3723]);
  assert.equal(rows[0].model, 'muse wonder');
  assert.equal(rows[1].model, undefined);
  assert.equal(rows[3].model, undefined);
  for (const bad of [vals + vals, vals.replace('70 tasks', '71 tasks'), vals.replace('0.1.0', '0.2.0'),
    vals.replace('12-11', '12-12'), vals.replace('Mini-SWE-agent', 'Other'), vals.replace('17.00m', '17.00k'),
    vals.replace('81.43%', '81.44%'), vals.replace('$1.23', '-'), vals.replace('1h02m03s', '1h62m'),
    vals.replace('Ergo 1.0 (12/11/26)', 'Ergo 1.0')]) {
    assert.throws(() => valsTable(bad, retrieved, resolve), /Vals Terminal/);
  }
});
