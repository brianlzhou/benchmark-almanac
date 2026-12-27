import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refreshBoardTables } from '../board-tables.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';
import { checkRtebRanks, checkRtebScores, rtebScoresAgree } from '../../leaderboards/rteb.ts';

const fields = {
  meanTask: 0.6, meanPrivate: null, meanPublic: null, meanTaskType: null,
  btScore: 1010, btScoreLow: 905, btScoreHigh: 1025,
  scoresByTaskType: {}, scoresByCustomGroup: {},
  scoresByTask: { a: 0.4, b: 0.8, closed: 0 },
};
const tasks = ['a', 'b'];

test('RTEB checks the published public mean even when all listed tasks have scores', () => {
  checkRtebScores(fields, tasks);
  assert.throws(() => checkRtebScores({ ...fields, scoresByCustomGroup: { unreviewed: 0 } }, tasks), /summary fields/);
  assert.throws(() => checkRtebScores({ ...fields, meanTask: 0.4 }, tasks), /public mean/);
  assert.throws(() => checkRtebScores({ ...fields, meanTask: null }, tasks), /public mean/);
  const partial = { ...fields, meanTask: null, scoresByTask: { a: 0, closed: 0.9 } };
  checkRtebScores(partial, tasks);
  assert.throws(() => checkRtebScores({ ...partial, meanTask: 0 }, tasks), /public mean/);
  assert.throws(() => checkRtebScores({ ...partial, scoresByTask: { closed: 1 } }, tasks), /public mean/);
});

test('RTEB keeps missing bounds on single-task views and rejects bad intervals', () => {
  const single = { ...fields, btScoreLow: null, btScoreHigh: null, meanTask: 0.4 };
  checkRtebScores(single, ['a']);
  assert.throws(() => checkRtebScores({ ...single, meanTask: 0.6 }, tasks), /interval/);
  assert.throws(() => checkRtebScores({ ...fields, btScoreLow: 1011 }, tasks), /interval/);
  assert.throws(() => checkRtebScores({ ...fields, btScoreHigh: Infinity }, tasks), /interval/);
});

test('RTEB validates public Borda ranks with ties and missing scores', () => {
  const rows = [
    { rank: 1, scoresByTask: { a: 0.8, b: 0.9, closed: 0 } },
    { rank: 2, scoresByTask: { a: 0.8, b: null, closed: 1 } },
    { rank: 2, scoresByTask: { a: 0.6, b: 0.6, closed: 0.2 } },
    { rank: 4, scoresByTask: { a: 0.6, b: 0.4, closed: 0 } },
  ];
  checkRtebRanks(rows, tasks);
  checkRtebRanks([...rows].reverse(), tasks);
  assert.throws(() => checkRtebRanks(rows, [...tasks, 'closed']), /Borda/);
  rows[1].rank = 3;
  assert.throws(() => checkRtebRanks(rows, tasks), /Borda/);
});

const polaris = 'Qdrant/polaris-embed-base-en-v1';
const english = 0.5195990909090908;

test('RTEB accepts only the reviewed English-only CUREv1 result', () => {
  for (const missing of [undefined, null]) {
    assert(rtebScoresAgree('eng', 'CUREv1', polaris, english, missing));
    assert(!rtebScoresAgree('eng', 'CUREv1', 'other', english, missing));
    for (const value of [0.52, 0, null, undefined]) {
      assert(!rtebScoresAgree('eng', 'CUREv1', polaris, value, missing));
    }
    for (const view of ['fra', 'health', 'code']) {
      assert(!rtebScoresAgree(view, 'CUREv1', polaris, english, missing));
    }
    assert(!rtebScoresAgree('eng', 'DS1000Retrieval', polaris, english, missing));
  }
});

test('RTEB still checks missing slices and scores shared across views', () => {
  assert(rtebScoresAgree('eng', 'CUREv1', polaris, 0.52, 0.48));
  assert(rtebScoresAgree('fra', 'CUREv1', 'other', 0, 0.48));
  assert(rtebScoresAgree('eng', 'CUREv1', 'other', null, undefined));
  assert(!rtebScoresAgree('eng', 'CUREv1', polaris, undefined, 0.48));
  assert(!rtebScoresAgree('health', 'CUREv1', polaris, 0.52, 0.48));
  assert(!rtebScoresAgree('eng', 'DS1000Retrieval', polaris, 0.4, 0.5));
});

test('RTEB refresh preserves the published English score even without a multilingual score', () => {
  const stored: MeasureTables = { rteb: [{
    key: 'rteb-v1-eng', title: 'English', condition: 'Public tasks', locator: 'CUREv1',
    source: 'https://example.org/rteb', retrieved: '2026-12-27',
    columns: [
      { name: 'Rating', definition: 'Bradley–Terry rating', unit: 'rating', better: 'higher', kind: 'score' },
      { name: 'CUREv1', definition: 'English score', unit: 'nDCG@10', better: 'higher', kind: 'score' },
    ],
    rows: [{ label: polaris, values: [1040, english] }, { label: 'Other', values: [990, null] }],
  }] };
  const input = JSON.stringify(stored, null, 2);
  const refresh = (t: MeasureTables) => refreshBoardTables(input, t, new Set(['rteb']), new Set());
  assert.equal(refresh(stored), input);
  const dropped = structuredClone(stored);
  dropped.rteb[0].rows.shift();
  assert.throws(() => refresh(dropped), /changed scope/);
  const blanked = structuredClone(stored);
  blanked.rteb[0].rows[0].values[1] = null;
  assert.throws(() => refresh(blanked), /changed scope/);
});
