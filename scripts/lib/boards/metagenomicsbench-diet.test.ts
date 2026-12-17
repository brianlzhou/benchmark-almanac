import assert from 'node:assert/strict';
import test from 'node:test';
import { dietRows } from '../../leaderboards/metagenomicsbench-diet.ts';

const id = 'metagenomicsbench-diet';
function sample() {
  const rows = Array.from({ length: 37 }, (_, i) => ({
    model: i === 0 ? 'Model 0*' : 'Model ' + (i % 25),
    modelVariant: i === 0 ? 'LSVP' : null,
    rank: i + 1, harness: i < 25 ? 'Pi' : 'Codex',
    scorePct: i === 0 ? 29.55 : 0, avgCost: 20.2155, avgTurns: 73.61, avgTokens: 13802463,
  }));
  return {
    resultVersion: 'v1',
    benchmarks: [{ id, label: 'MetagenomicsBench-Diet', canonicalUrl: 'https://benchmarks.bio/metagenomics-diet',
      v2EvaluationCount: 44, excludeFromOverall: true }],
    benchmarkLeaderboards: { [id]: rows, metagenomics: [{ model: 'Other board', scorePct: 99 }] },
  };
}

test('Diet keeps the published percentage, harness, variant and usage in the reported units', () => {
  const rows = dietRows(sample());
  assert.equal(rows.length, 37);
  assert.deepEqual(rows[0], { model: 'Model 0', setting: 'LSVP', harness: 'Pi', score: 29.55,
    trials: 3, cost: 20.2155, preserveCostPrecision: true, metrics: { rank: 1, turns: 73.61, totalTokens: 13802463 } });
  assert.equal(rows[25].score, 0);
  assert.equal(rows[25].harness, 'Codex');
});

test('Diet never substitutes the 100-evaluation board or a different edition', () => {
  for (const mutate of [
    (s: ReturnType<typeof sample>) => { s.resultVersion = 'v2'; },
    (s: ReturnType<typeof sample>) => { s.benchmarks[0].id = 'metagenomics'; },
    (s: ReturnType<typeof sample>) => { s.benchmarks[0].v2EvaluationCount = 100; },
    (s: ReturnType<typeof sample>) => { s.benchmarks[0].excludeFromOverall = false; },
    (s: ReturnType<typeof sample>) => { s.benchmarks.push(s.benchmarks[0]); },
    (s: ReturnType<typeof sample>) => { s.benchmarkLeaderboards[id].pop(); },
  ]) {
    const input = sample();
    mutate(input);
    assert.throws(() => dietRows(input), /scope/);
  }
});

test('Diet rejects ambiguous identities, changed scale, invalid ranks and missing usage', () => {
  for (const patch of [{ modelVariant: null }, { model: 'Model 0' }, { harness: '' }, { rank: 2 },
    { scorePct: 0.2955 }, { scorePct: 101 }, { avgTurns: NaN }, { avgCost: null }, { avgTokens: -1 }]) {
    const input = sample();
    Object.assign(input.benchmarkLeaderboards[id][0], patch);
    assert.throws(() => dietRows(input), /row/);
  }
  const input = sample();
  input.benchmarkLeaderboards[id][1].model = 'Model 2';
  assert.throws(() => dietRows(input), /row/);
});
