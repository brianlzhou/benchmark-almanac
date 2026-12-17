import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkMedian, paperRows, reportTables } from './vla-reports.ts';

const entry = (i: number) => ({
  name_in_paper: 'Policy ' + i, display_name: 'Policy ' + i, benchmark: 'kinetix',
  reported_paper: 'https://arxiv.org/abs/2601.20130', weight_type: 'finetuned',
  suite_scores: { d0: 90, d1: 70, d2: 60, d3: 50, d4: 0 } as Record<string, number>,
  overall_score: null as number | null, task_scores: {} as Record<string, number>,
});

test('Kinetix keeps the reporting paper, individual delays and printed zeroes', () => {
  const runs = Array.from({ length: 9 }, (_, i) => entry(i));
  runs[0].display_name += ' (from Example)';
  const average = { ...entry(9), suite_scores: {}, task_scores: { reported_avg: 53 } };
  const rows = paperRows('kinetix', [average, ...runs]);
  assert.equal(rows.length, 9);
  assert.deepEqual(rows[0], { model: 'Policy 0', score: 90, setting: 'Finetuned, from Example',
    link: runs[0].reported_paper, metrics: { d1: 70, d2: 60, d3: 50, d4: 0 } });
  assert.throws(() => paperRows('kinetix', runs.slice(1)));
  assert.throws(() => paperRows('kinetix', [runs[1], ...runs.slice(1)]));
  delete runs[1].suite_scores.d0;
  runs[1].overall_score = 90;
  assert.throws(() => paperRows('kinetix', runs));
});

test('ManiSkill2 needs five task scores and a matching published total from the same paper', () => {
  const runs = Array.from({ length: 13 }, (_, i) => ({
    ...entry(i), benchmark: 'maniskill2', overall_score: 40,
    task_scores: { PickCube: 100, StackCube: 50, PickSingleYCB: 30, PickSingleEGAD: 20, PickClutterYCB: 0 },
  }));
  assert.equal(paperRows('maniskill2', runs)[0].metrics?.pickClutterYcb, 0);
  runs[0].task_scores.PickCube = 101;
  runs[1].task_scores.PickCube = 99;
  assert.throws(() => paperRows('maniskill2', runs));
  runs[0].task_scores.PickCube = 100;
  assert.throws(() => paperRows('maniskill2', runs));
});

test('VLA comparisons require a published median that agrees with the report values and counts', () => {
  const result = { median: 63.55, papers: 2, reports: { a: 77.9, b: 49.2 } };
  assert.doesNotThrow(() => checkMedian(result));
  assert.doesNotThrow(() => checkMedian({ median: 2, papers: 3, reports: { a: 5, b: 0, c: 2 } }));
  assert.throws(() => checkMedian({ ...result, papers: 1 }));
  assert.throws(() => checkMedian({ ...result, median: 49.2 }));
  assert.throws(() => checkMedian({ ...result, reports: {} }));
  assert.throws(() => checkMedian({ ...result, median: NaN }));
});

test('Kinetix keeps the FASTER comparison under its measured delays only', () => {
  const id = '2603.19199';
  const metric = (value: number, paper: string) => ({
    median: value, first_party: value, papers: 1, reports: { [paper]: value },
  });
  const spec = { name: 'Kinetix', metrics: ['overall', 'd0', 'd1', 'd2', 'd3', 'd4'], range: [0, 100] };
  const runs: Parameters<typeof reportTables>[1]['models']['kinetix'] = {};
  const data = {
    generated: '2026-12-13', benchmarks: { kinetix: spec, maniskill2: spec },
    papers: { [id]: {}, '2606.25985': {}, '2601.20130': {} }, models: { kinetix: runs, maniskill2: {} },
  };
  for (const [name, score] of Object.entries({
    'Naive Async': 49.2, BID: 55.3, 'Inference-time RTC': 61.4, 'Training-Time RTC': 72.6,
    REMAC: 77.9, VLASH: 81.3, FASTer: 86.9,
  })) {
    runs[name] = { name, paper: id, metrics: {
      overall: metric(score, id), [name === 'FASTer' ? 'd1' : 'd4']: metric(score, id),
    } };
  }
  for (const name of ['A', 'B']) {
    runs[name] = { name, paper: '2606.25985', metrics: { d0: {
      median: 50, papers: 2, first_party: 0, reports: { '2606.25985': 0, '2601.20130': 100 },
    } } };
  }
  const read = () => reportTables('kinetix', data, '2026-12-17');
  const [medians, reports] = read();
  assert.deepEqual(medians.rows.find(r => r.label === 'FASTer')?.values, [null, 86.9, null, null, null]);
  assert.deepEqual(medians.rows.find(r => r.label === 'BID')?.values, [null, null, null, null, 55.3]);
  assert.equal(reports.rows.length, 11);
  assert.equal(reports.rows.find(r => r.label === 'A' && r.setting?.includes('model paper'))?.values[0], 0);
  runs.A.metrics.d0.first_party = 100;
  assert.throws(read, /first-party/);
  runs.A.metrics.d0.first_party = 0;
  runs.BID.metrics.overall = metric(61, id);
  assert.throws(read, /aggregate/);
  delete runs.BID.metrics.overall;
  runs.BID.metrics.d1 = runs.BID.metrics.d4;
  delete runs.BID.metrics.d4;
  assert.throws(read, /Table 11/);
  assert.throws(() => reportTables('kinetix', data, '2026-12-12'), /publication/);
});
