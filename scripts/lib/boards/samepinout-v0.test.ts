import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/samepinout-v0.ts';
import { eligibleRuns, openBookPart, openBookRun, sharedRanks, voidHeadline } from '../../../src/lib/score-eligibility.ts';
import type { Score } from '../../../src/lib/types.ts';

const id = 'samepinout-v0';
function fixture() {
  const columns = Array.from({ length: 15 }, (_, i) => ({
    model: 'Model ' + i, channel: 'api', setting: 'closed', complete: true, n: 201,
    valid: true, void: false, format_fail: 0.2, judge_acc: 0.45, full_correct: 0.3,
  }));
  Object.assign(columns[1], { format_fail: 0.200001, void: true, valid: false });
  columns.push({ ...columns[0], setting: 'open', valid: false, void: true, format_fail: 0.35 });
  columns.push({ ...columns[0], model: columns[1].model, setting: 'open', judge_acc: 1, full_correct: 0.8 });
  columns.push({ ...columns[2], setting: 'open', complete: false, valid: false });
  return { experiment_void: false, scored_questions: 201, columns };
}

test('SamePinout checks the exact 20% limit separately for open and closed runs', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(fixture()));
  const rows = await board.fetch();
  assert.equal(rows.length, 15);
  assert.equal(rows[0].verified, true);
  assert.equal(rows[1].verified, false);
  assert.equal(rows[0].metrics?.formatFail, rows[1].metrics?.formatFail);
  assert.deepEqual(rows.map(r => r.metrics?.openJudgeAcc).filter(v => v !== undefined), [100]);
  assert.equal(rows[1].metrics?.openFullCorrect, 80);
  assert.equal(rows[2].metrics?.openFullCorrect, undefined);
});

test('SamePinout rejects conflicting or missing flags, invalid rates and ambiguous pairings', async t => {
  let data = fixture();
  t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const edits: ((d: typeof data) => void)[] = [
    d => d.experiment_void = true, d => d.scored_questions = 204, d => d.columns[0].n = 204,
    d => d.columns[0].valid = false, d => d.columns[16].void = true,
    d => Object.assign(d.columns[0], { valid: undefined }), d => Object.assign(d.columns[16], { format_fail: null }),
    d => d.columns[0].format_fail = -1, d => d.columns[1].format_fail = 1.01,
    d => d.columns[1].judge_acc = 1.5, d => d.columns[16].full_correct = -0.1,
    d => d.columns[16].complete = false,
    d => d.columns.filter(c => c.setting === 'closed').forEach(c => Object.assign(c, { valid: false, void: true, format_fail: 0.3 })),
    d => d.columns.push(d.columns[15]), d => d.columns[16].channel = 'elsewhere',
  ];
  for (const change of edits) {
    data = fixture();
    change(data);
    await assert.rejects(board.fetch(), /SamePinout/);
  }
});

test('the site keeps both open-book measures without ranking any void headline or its other metrics', () => {
  const run: Score = {
    benchmark: id, model: 'demo', value: 45, source: 'leaderboard', unit: '%',
    setting: 'closed-book, Direct API, void (>20% format fail)', info: { verified: false, run: '2026-12-04' },
    metrics: { formatFail: 33, fullCorrect: 30, openJudgeAcc: 100, openFullCorrect: 80 },
  };
  const other = { ...run, benchmark: 'agentworld-collaboration' };
  const valid = { ...run, model: 'valid', info: { verified: true } };
  const named = { ...run, model: '', name: 'Unlisted' };
  const { ranked, parts } = eligibleRuns([run, named, valid, other, { ...run, metrics: { formatFail: 80 } }]);
  assert.deepEqual(ranked, [valid, other]);
  assert.equal(voidHeadline(id), true);
  assert.equal(voidHeadline(other.benchmark, false), false);
  assert.equal(openBookRun(other), undefined);
  assert.equal(parts.length, 2);
  assert.deepEqual(parts[0].metrics, { openJudgeAcc: 100, openFullCorrect: 80 });
  assert.equal(parts[0].setting, 'open-book, Direct API');
  assert.equal(parts[0].value, undefined);
  assert.equal(parts[0].info, undefined);
  assert.equal(parts[1].name, 'Unlisted');
  assert.equal(openBookPart(id, 'formatFail'), false);
  assert.equal(openBookPart(other.benchmark, 'openJudgeAcc'), false);
  assert.deepEqual(sharedRanks([100, 100, 99.99, 99.99, 0]), [1, 1, 3, 3, 5]);
});
