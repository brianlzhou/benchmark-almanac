import test from 'node:test';
import assert from 'node:assert/strict';
import { axisRows } from './axis-spatial.ts';
import { euroPairRows, euroTestRows } from './euroeval-pair.ts';

const header = 'Rank,Model,Open,Parameters,Vocabulary,Context,angry_tweets_scored,angry_tweets_failures,<a>angry_tweets</a>,other';
const sample = '1,"<a>Example (zero-shot, val)</a>",✓,2000000000,50000,8192,1280,1,-2.50 ± 1.00 / 44.00 ± 3.50,90 / 91';
const empty = '2,Missing,✗,?,?,?,-,-,-,100 / 100';
const testRun = '3,Second,✗,?,?,?,10,0,0 ± 0 / 0 ± 0,85 / 90';
const dataset = [header, sample, empty, testRun].join('\n');

test('EuroEval reads both measurements for the same split and preserves zeros', () => {
  const [first, next, ...rest] = euroPairRows('Source\n' + dataset, 'angry_tweets');
  assert.equal(rest.length, 0);
  assert.equal(first.setting, 'zero-shot, val');
  assert.equal(first.score, -2.5);
  assert.equal(first.params, 2);
  assert.equal(first.open, true);
  assert.deepEqual(first.metrics, {
    macroF1: 44, macroF1Ci: 3.5, scored: 1280, failures: 1, vocabulary: 50000,
    contextWindow: 8192, ciLow: -3.5, ciHigh: -1.5,
  });
  assert.equal(next.score, 0);
  assert.equal(next.metrics?.macroF1, 0);
  assert.equal(next.metrics?.macroF1Ci, 0);
  assert.equal(next.low, 0);
  assert.equal(next.high, 0);
  assert.equal(next.open, false);
});

test('EuroEval keeps validation out of the test ranking even with settings and both scores present', () => {
  const input = [header, sample, ...Array.from({length: 76}, (_, i) => testRun.replace('Second', 'System ' + i))].join('\r\n');
  const news = input.replaceAll('angry_tweets', 'err_news').replace('-2.50', '2.50');
  const result = euroTestRows(news, 'err_news');
  assert.equal(result.length, 76);
  assert(result.every(r => r.metrics?.chrf4 === 0 && r.model.startsWith('System ')));
  assert.throws(() => euroTestRows(input, 'angry_tweets'), /Incomplete/);
  assert.throws(() => euroPairRows(input.replaceAll('angry_tweets', 'err_news'), 'err_news'), /Invalid/);
});

test('EuroEval rejects duplicated or changed columns, runs, counts, settings and incomplete pairs', () => {
  for (const bad of [
    dataset.replace('other', 'angry_tweets'),
    dataset.replace('Context', 'Vocabulary'),
    dataset + '\n' + sample,
    dataset.replace('1280', '-1'),
    dataset.replace('8192', '1.1'),
    dataset.replace('zero-shot, val', 'tuned'),
    dataset.replace(' ± 3.50', ''),
    dataset.replace(' / 44.00', ' / 110.00'),
    dataset.replace('-2.50', '-102.50'),
    dataset.replace(',✓,', ',?,'),
  ]) assert.throws(() => euroPairRows(bad, 'angry_tweets'));
});

test('FoSent and GuiaCat keep signed test scores separate from macro F1 and validation', () => {
  for (const [task, count] of [['fosent', 364], ['guia_cat', 153]] as const) {
    const trial = sample.replace(' (zero-shot, val)', ' (zero-shot)');
    const csv = [header, sample, empty, ...Array.from({ length: count }, (_, i) => trial.replace('Example', 'Case ' + i))]
      .join('\n').replaceAll('angry_tweets', task);
    const rows = euroTestRows(csv, task);
    assert.equal(rows.length, count);
    assert(rows.every(r => r.setting === 'zero-shot' && r.score === -2.5 && r.metrics?.macroF1 === 44));
    assert.throws(() => euroTestRows(csv.replaceAll('1280,1', '1280,1281'), task), /Invalid/);
    assert.throws(() => euroTestRows(csv.replaceAll('zero-shot)', 'val)'), task), /Incomplete/);
  }
});

type Dot = { m: number; v: number; pt?: (number | null)[]; p?: string };
const indices = Array.from({ length: 90 }, (_, i) => i);
function chart(change: (input: Record<string, Dot[]>) => void = () => {}, id = 'earth-bench') {
  const points = indices.map(i => ({
    model: 'Example ' + i + ' (Fast)', harness: 'One', slug: 's' + i, url: '/arena/models/s' + i,
  }));
  const models = [...points, ...points.slice().reverse()];
  const panels: Record<string, Dot[]> = {
    score: indices.map(i => ({m: i, v: i})),
    cost: indices.map(i => ({m: 179 - i, v: i, pt: [i, null, 0, null]})).reverse(),
    tokens: indices.map(i => ({m: 179 - i, v: 10 + i, pt: [10, 0, i]})),
    time: indices.map(i => ({m: i, v: i / 2})).reverse(),
  };
  panels.score[5].p = 'range 4 to 6 while 2 attempts are pending';
  change(panels);
  return '<script id="chart-models">' + JSON.stringify(models) + '</script>' +
    Object.entries(panels).map(([name, data]) =>
      '<div class="tabpanel" id="' + id + '-' + name + '-all" data-rows=\'' + JSON.stringify(data) + '\'></div>',
    ).join('');
}

test('Axis Spatial joins reversed panels by slug and keeps cost, output and total tokens distinct', () => {
  const rows = axisRows(chart(), 'earth-bench');
  assert.equal(rows.length, 90);
  assert.equal(rows[0].cost, 0);
  assert.equal(rows[0].tokens, 0);
  assert.equal(rows[11].model, 'Example 11');
  assert.equal(rows[11].setting, 'Fast');
  assert.equal(rows[11].cost, 11);
  assert.equal(rows[11].metrics?.latency, 330);
  assert.equal(rows[11].metrics?.totalTokens, 21);
  assert.equal(rows[11].tokens, 11);
  assert.equal(rows[11].metrics?.cachedInput, 0);
  assert.equal(rows[11].metrics?.cachedCost, undefined);
  assert.equal(rows[5].metrics?.minimumPendingScore, 4);
  assert.equal(rows[5].metrics?.maximumPendingScore, 6);
  assert.equal(rows[5].metrics?.pending, 2);
  assert.equal(rows[5].low, undefined);
  assert.equal(rows[5].high, undefined);
  const geo = axisRows(chart(p => { p.cost.shift(); }, 'geoagentbench'), 'geoagentbench');
  assert.equal(geo[89].cost, undefined);
  assert.equal(geo[89].metrics?.timeMinutes, 44.5);
  assert.equal(geo[89].setting, 'fast');
});

test('Axis Spatial rejects inconsistent dimensions, duplicate slugs, negative tokens and invalid pending ranges', () => {
  const mutations: ((q: Record<string, Dot[]>) => void)[] = [
    q => q.score.pop(),
    q => q.tokens.pop(),
    q => q.cost.splice(0, 12),
    q => { q.time[0].m = q.time[1].m; },
    q => { q.cost[0].m = 200; },
    q => { q.tokens[0].pt = [11, 0, -1]; },
    q => { q.cost[0].v++; },
    q => { q.score[0].v = 101; },
    q => { q.score[5].p = 'range 6 to 7 while 1 attempt is pending'; },
  ];
  for (const mutate of mutations) assert.throws(() => axisRows(chart(mutate), 'earth-bench'));
  assert.throws(() => axisRows(chart().replace('Example 0 (Fast)', 'Changed'), 'earth-bench'));
  assert.throws(() => axisRows(chart(), 'geoagentbench'));
});
