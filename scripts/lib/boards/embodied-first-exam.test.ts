import assert from 'node:assert/strict';
import test from 'node:test';
import board, { examRows } from '../../leaderboards/embodied-first-exam.ts';
import { scoreValues } from '../score-precision.ts';

function sample(): Parameters<typeof examRows>[0] {
  const runs = Array.from({ length: 12 }, (_, i) => 'base' + i);
  const all = [...runs, 'extra', 'partial', 'same', 'tie', 'off'];
  return {
    runs: all.map(id => ({ id, model: id, effort: 'High', harness: runs.includes(id) || id === 'same' ? 'Base' : 'Other',
      agent_s: 120, agent_n: 3, est_usd: 9, est_n: 3 })),
    leaderboard: { shared: {
      runs, alt_runs: ['partial', 'extra', 'same', 'tie'], core_off: ['off'],
      views: { standard: {
        tests: 481,
        scores: Object.fromEntries(all.map(id => [id, id === 'partial' ? [470, 481, 470] : [160, 481, 481]])),
        usage: {
          base0: { n: 481, input: 1234567891, output: 654321, sec: 1200, cost_n: 480, cost: 824.1234567 },
          extra: { n: 481, input: 1111111111, output: 123456, sec: 1000, cost_n: 481, cost: 113.0123456 },
        },
      } },
    } },
  };
}

test('the Standard board picks the best complete additional harness and keeps registration order on ties', () => {
  const data = sample();
  const rows = examRows(data);
  assert.equal(rows.length, 13);
  assert.equal(rows.at(-1)?.model, 'extra');
  assert.equal(rows[0].cost, 3);
  assert.equal(rows[0].metrics?.standardTrials, 481);
  assert.equal(rows[0].metrics?.standardPricedTrials, 480);
  assert.equal(rows[1].metrics?.standardCost, undefined);
  const { metrics } = scoreValues(rows[0], false, board.exactMetrics);
  assert.equal(metrics.standardCost, 824.1234567);
  assert.equal(metrics.standardInputTokens, 1234567891);
  const standard = data.leaderboard.shared.views.standard;
  standard.scores.tie[0] = 161;
  standard.usage!.tie = { ...standard.usage!.extra };
  assert.equal(examRows(data).at(-1)?.model, 'tie');
});

test('Standard rejects incomplete usage, conflicting token totals and duplicate membership', () => {
  const data = sample();
  const standard = data.leaderboard.shared.views.standard;
  const u = standard.usage!.extra;
  for (const bad of [{ n: 480 }, { cost_n: 482 }, { cost: NaN }, { sec: -1 }, { output: -1 }, { input: 1.2 }]) {
    standard.usage!.extra = { ...u, ...bad };
    assert.throws(() => examRows(data));
  }
  standard.usage!.extra = u;
  const run = data.runs.find(r => r.id === 'extra')!;
  Object.assign(run, { input_tokens: 5, output_tokens: u.output, tok_n: u.n });
  assert.throws(() => examRows(data));
  run.input_tokens = u.input;
  assert.equal(examRows(data).length, 13);
  data.leaderboard.shared.alt_runs.push('base0');
  assert.throws(() => examRows(data));
});
