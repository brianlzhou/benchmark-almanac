import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/rsi-inference-bench.ts';

// Keep a small synthetic release here. Even internally consistent new results
// need review before the next joint fit can replace the current comparison.
test('RSI-Inference preserves the existing comparison when Apple changes a release', async t => {
  const agents = Array.from({ length: 22 }, (_, i) => ({
    name: 'Agent ' + i, rank: i + 1, complete: true, rating: 1510.5 - i,
    ms: 0.5, ms_lo: 0.4, ms_hi: 0.6, opt: 1.5, opt_lo: 1, opt_hi: 2,
    runs: { all: { n: 37, cost: { mean: 5 }, tok_out: { mean: 200 }, hours: { mean: 2 } } },
  }));
  const tasks = Array.from({ length: 37 }, (_, i) => ({
    id: 'task' + i, title: 'Task ' + i, track: i < 10 ? 'model_support' : 'regression',
    results: agents.map(a => ({ agent: a.name, pass_at_1: 0.5, speedup: 1.5 })),
  }));
  const snapshot = '2026-12-18T05:28:00Z';
  const data = {
    schema: 'rsi-inference-leaderboard/1', snapshot: { utc: snapshot }, results_scored: 814, tasks,
    rating: { name: 'Category-weighted Bradley-Terry rating on the Elo scale', mean: 1500,
      model_support_tie_break: 'f2p', pair_comparisons: 8547,
      weights: { model_support: 0.25, throughput_optimization: 0.5, regression: 0.25 } },
    joint: agents.map(({ name, rating, rank, complete }) => ({ agent: name, rating, rank, complete })),
  };
  let extra = '';
  const steps = { agents: Object.fromEntries(agents.map(a => [a.name, { mean: 3 }])) };
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, 'https://apple-aiml-research.github.io/ml-rsi-inference-bench/');
    assert.equal(options.redirect, 'error');
    return new Response('window.RSI_LEADERBOARD=' + JSON.stringify(data) +
      ';window.OV=' + JSON.stringify({ agents, snapshot }) + ';window.STEPS=' + JSON.stringify(steps) +
      ';window.OV=()=>{};' + extra);
  });
  const parts = board.parts;
  await assert.rejects(board.fetch(), /review and preserve/);
  extra = 'window.OV = {}';
  await assert.rejects(board.fetch(), /ambiguous/);
  extra = '';
  data.joint[0].rating++;
  await assert.rejects(board.fetch(), /Incomplete joint/);
  data.joint[0].rating--;
  tasks[0].results[0].agent = agents[1].name;
  await assert.rejects(board.fetch(), /task coverage/);
  data.tasks.pop();
  await assert.rejects(board.fetch(), /incomplete release/);
  assert.equal(board.parts, parts);
});
