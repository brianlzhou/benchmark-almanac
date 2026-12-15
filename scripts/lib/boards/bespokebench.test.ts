import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { bespokeRows, editionModels } from '../../leaderboards/bespokebench-edition-02.ts';

function reports(): Parameters<typeof bespokeRows> {
  const common = {
    benchmark: 'BespokeBench', edition: 'Edition 02', published: '2026-12-13', ranking_allowed: true,
    report_sha256: 'a'.repeat(64), metric_definition_sha256: 'b'.repeat(64),
    metric: 'bespokebench-score-v2', baseline: 'DuckDB 2.0.0', model_count: 13, query_count: 15,
    attempts_per_model_query: 5, planned_attempts: 975, correct_attempts: 970,
  };
  const queries = Object.entries(board.parts!).map(([query_id, p]) => ({
    query_id, duckdb_baseline_seconds: 1, label: (typeof p === 'string' ? p : p.name).replace('SNB BI ', 'SNB BI BI '),
  }));
  const rank: Parameters<typeof bespokeRows>[0] = { ...common, unit: 'ratio', higher_is_better: true, results: [] };
  const grid: Parameters<typeof bespokeRows>[1] = { ...common, queries, results: [] };
  const lines = ['model_id,model,query_id,query_label,attempt,outcome,raw_speedup,agent_seconds,agent_query_cycles,estimated_cost_usd,cost_is_lower_bound,output_tokens'];
  for (const [i, [model_id, model]] of Object.entries(editionModels).entries()) {
    const overall = i === 12 ? 0.1 ** (2 / 15) : 1;
    const correct = i === 12 ? 70 : 75;
    rank.results.push({
      model, model_id, rank: i + 1, date: common.published, score: overall,
      score_ci95_lower: 0.7, score_ci95_upper: 1.2, workload_speedup: i === 12 ? 15 / 24 : 1,
      workload_speedup_ci95_lower: 0.6, workload_speedup_ci95_upper: 2.1,
      planned_attempts: 75, correct_attempts: correct, success_rate: correct / 75,
      success_rate_ci95_lower: 0.9, success_rate_ci95_upper: 1,
    });
    for (const { query_id, label } of queries) {
      const failed = i === 12 && query_id === 'q1';
      const speed = i === 12 && query_id === 'q6' ? 0.03 : 1;
      grid.results.push({
        model, model_id, query_id, query_label: label, score_v2_all_5: failed || speed < 0.1 ? 0.1 : 1,
        planned_attempts: 5, correct_attempts: failed ? 0 : 5, success_rate: failed ? 0 : 1,
        best_correct_attempt: failed ? null : 1, best_correct_speedup: failed ? null : speed,
      });
      for (let n = 1; n <= 5; n++) {
        lines.push([model_id, model, query_id, label, n, failed ? 'grader_disqualified' : 'correct_and_timed',
          failed ? '' : speed, 120, 20, 2, i === 1 && n === 1 && query_id === 'q1', 300].join(','));
      }
    }
  }
  return [rank, grid, lines.join('\n')];
}

test('BespokeBench keeps all attempts, floors speedups and separates lower bounds from complete cost estimates', () => {
  const rows = bespokeRows(...reports());
  assert.equal(rows.length, 13);
  assert.equal(rows[0].score, 1);
  assert.equal(rows[12].metrics?.workload, 15 / 24);
  assert.equal(rows[0].link, 'https://www.embucket.com/bespokebench/traces#openai-astra-6-3');
  assert.equal(rows[0].harness, undefined);
  assert.equal(rows[0].setting, 'Maximum reasoning effort');
  assert.equal(rows[0].cost, 2);
  assert.equal(rows[1].harness, 'mini-SWE-agent');
  assert.equal(rows[1].cost, undefined);
  assert.equal(rows[1].metrics?.lowerBoundCost, 2);
  assert.equal(rows[1].metrics?.incompleteCosts, 1);
  assert.equal(rows[12].trials, 75);
  assert.equal(rows[12].metrics?.grader, 5);
  assert.equal(rows[12].metrics?.q1_best, undefined);
  assert.equal(rows[12].metrics?.q6_best, 0.03);
  assert.equal(rows[12].metrics?.q6, 0.1);
  assert.equal(rows[12].score, 0.1 ** (2 / 15));
});

test('BespokeBench rejects mismatched editions, query labels, score totals and ranks', () => {
  const [r, q, csv] = reports();
  assert.throws(() => bespokeRows(r, { ...q, report_sha256: 'c'.repeat(64) }, csv));
  assert.throws(() => bespokeRows(r, { ...q, metric_definition_sha256: 'c'.repeat(64) }, csv));
  assert.throws(() => bespokeRows({ ...r, ranking_allowed: false }, q, csv));
  assert.throws(() => bespokeRows(r, { ...q, results: q.results.slice(1) }, csv));
  for (const change of [{ workload_speedup: 1.1 }, { rank: 2 }, { score: 1.1 }, { correct_attempts: 74 }, { score_ci95_upper: 0.95 }]) {
    const copy = structuredClone(r);
    Object.assign(copy.results[0], change);
    assert.throws(() => bespokeRows(copy, q, csv));
  }
  q.results[0].query_label = 'different';
  assert.throws(() => bespokeRows(r, q, csv));
});

test('BespokeBench rejects duplicate or missing attempts, bad timings and missing usage data', () => {
  const [r, q, csv] = reports();
  for (const [from, to] of [
    ['Q1,1,correct', 'Q1,2,correct'], ['grader_disqualified,,', 'grader_disqualified,3,'],
    ['correct_and_timed,1,', 'correct_and_timed,2,'], ['20,2,false', '20,,false'], ['20,2,false', '20,2,'],
  ]) {
    assert.ok(csv.includes(from));
    assert.throws(() => bespokeRows(r, q, csv.replace(from, to)));
  }
  assert.throws(() => bespokeRows(r, q, csv.slice(0, csv.lastIndexOf('\n'))));
});
