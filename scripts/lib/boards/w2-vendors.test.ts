import test from 'node:test';
import assert from 'node:assert/strict';
import { biasRows } from './lech-judge-bias.ts';
import { fleRows, type FleData } from '../../leaderboards/finance-last-exam.ts';

test('bias results preserve direction while ranking both sides by distance from neutrality', () => {
  const md = '| Model | Effect |\n| --- | ---: |\n| Alpha (high) | -8.0 (-10 to -6) |\n| Beta | +3.0 |\n| Gamma | 0.0 |';
  const rows = biasRows(md, 'Effect', 0);
  assert.deepEqual(rows.map(r => r.score), [8, 3, 0]);
  assert.equal(rows[0].metrics?.signedChange, -8);
  assert.equal(rows[0].setting, 'high');
  assert.equal(rows[0].model, 'Alpha');
  assert.throws(() => biasRows(md, 'Missing', 0), /Missing bias table/);
  assert.throws(() => biasRows(md.replace('+3.0', 'withheld'), 'Effect', 0), /Invalid bias result/);
});

test('win-credit shares use 50 as neutral but gender-label gaps use zero', () => {
  const md = '| Judge | Share | Gap |\n| --- | ---: | ---: |\n| Alpha | 47.0% | -6.0 |';
  assert.equal(biasRows(md, 'Share', 50)[0].score, 3);
  assert.equal(biasRows(md, 'Gap', 0)[0].score, 6);
});

test('FLE weights tasks rather than verticals and keeps the default brief as the headline', () => {
  const data: FleData = { meta: { updated: 'December 4, 2026', scoredTasks: 4 }, models: [{ id: 'a', name: 'Alpha', note: 'preview checkpoint' }], scores: {
    pe: { tasks: ['a', 'b', 'c'], summary: { a: [20, 60, 40] } },
    ib: { tasks: ['d'], summary: { a: [80, 100, 90] } },
  } };
  const rows = fleRows(data);
  assert.deepEqual(rows.map(r => r.score), [35]);
  assert.deepEqual(rows.map(r => r.setting), ['short brief, preview checkpoint']);
  assert.equal(rows[0].metrics?.ib, 80);
  assert.equal(rows[0].metrics?.detailedBrief, 70);
  assert.equal(rows[0].metrics?.averageBriefs, 52.5);
  data.scores.ib.summary = {};
  assert.throws(() => fleRows(data), /Missing FLE summary/);
});
