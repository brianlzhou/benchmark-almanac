import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseIntervalQA } from '../../leaderboards/intervalqa.ts';
import { parseMetrResults } from '../../leaderboards/metr-time-horizon.ts';

const table = [
  ['Parameters', 'Point Estimate Distance', 'Conf. Interval Length', 'RMS Calibration Error'],
  ['22M', '20.8', '2072.4', '19.1'],
  ['44M', '20.3', '1115.7', '16.6'],
  ['86M', '19.6', '763.1', '16.9'],
  ['304M', '18.1', '305.4', '13.5'],
].map(row => '<tr><td>' + row.join('</td><td>') + '</td></tr>').join('');
const interval = '<figure id="S5.T3"><table>' + table +
  '</table><figcaption>Table 3: Results for DeBERTa-v3 models</figcaption></figure>';
const forecast = '<figure id="S3.T2"><table><tr><th>Model</th><th>Parameters</th><th>T/F</th>' +
  '<th>MCQ</th><th>Numerical</th><th>Score</th><th>Average</th></tr></table></figure>';

test('IntervalQA reads the calibration study even when the paper also reports forecasts', () => {
  const rows = parseIntervalQA(forecast + interval);
  assert.deepEqual(rows.map(row => row.score), [19.1, 16.6, 16.9, 13.5]);
  assert.equal(rows[0].model, 'DeBERTa-v3-xsmall');
  assert.deepEqual(rows[0].metrics, { pointEstimateDistance: 20.8, intervalLength: 2072.4 });
});

test('IntervalQA rejects missing tables, renamed columns and duplicate or invalid model rows', () => {
  for (const html of [
    forecast, interval + interval, interval.replace('RMS Calibration Error', 'Accuracy'),
    interval.replace('22M', '44M'), interval.replace('86M', '85M'), interval.replace('13.5', '–'),
    interval.replace('16.6', '101'), interval.replace('305.4', '-0.2'),
  ]) assert.throws(() => parseIntervalQA(html));
});

const chart = "'o4-mini': { name: 'o4-mini' }, 'gpt-oss-120b': { name: 'gpt-oss-120b' }";
const result = (id: string, minutes: number) => [
  '  ' + id + ':',
  '    metrics:',
  '      average_score:',
  '        estimate: 0.5',
  '      p50_horizon_length:',
  '        ci_high: 150',
  '        ci_low: 15',
  '        estimate: ' + minutes,
  '      p80_horizon_length:',
  '        ci_high: 30',
  '        ci_low: 1',
  '        estimate: 10',
  '    release_date: 2025-04-16',
  '    scaffolds:',
  '    - null',
  '',
].join('\n');
const yaml = 'benchmark_name: test\nresults:\n' + result('o4-mini', 76.748308) + result('gpt-oss-120b', 45.110184);

test('METR reads both hyphenated keys, their labels and both uncertainty intervals', () => {
  const rows = parseMetrResults(yaml, chart);
  assert.deepEqual(rows.map(row => [row.model, row.score]), [['o4-mini', 76.748308], ['gpt-oss-120b', 45.110184]]);
  assert.deepEqual(rows[0].metrics, { ciLow: 15, ciHigh: 150, p80: 10, p80Low: 1, p80High: 30, averageScore: 50 });
  assert.deepEqual(parseMetrResults(yaml.replaceAll('\n', '\r\n'), chart), rows);
});

test('METR rejects incomplete data instead of silently removing one model', () => {
  for (const source of [
    yaml.replace('results:', 'records:'), yaml.replace('o4-mini', 'o4.mini'),
    yaml.replace('o4-mini', 'gpt-oss-120b'), yaml.replace('76.748308', '1min'),
    yaml.replace('76.748308', '-1'), yaml.replace('p50_horizon_length', 'p90_horizon_length'),
    yaml.replace('ci_low:', 'lower:'), yaml.replace('0.5', '2.5'),
  ]) assert.throws(() => parseMetrResults(source, chart));
  assert.throws(() => parseMetrResults(yaml, ''));
  assert.throws(() => parseMetrResults(yaml, chart.replace('o4-mini', 'o4')));
});
