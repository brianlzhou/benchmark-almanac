import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreValues } from '../score-precision.ts';
import { oeisOpen, oeisRows, oeisRuns, oeisVariants } from './oeis-open.ts';

type Results = Parameters<typeof oeisRuns>[0];

function fixture(): Results {
  const models = [
    ['ant', 'Claude Opus 4.8'], ['oai', 'GPT-5.5'], ['gdm', 'Gemini 3.5 Flash'], ['gemini31pro', 'Gemini 3.1 Pro'],
    ['fable', 'Claude Fable 5'], ['grok46', 'Grok 4.6'], ['sol', 'GPT-5.6 Sol'],
    ['fable51', 'Claude Fable 5.1'], ['gpt6astra', 'GPT-6 Astra'],
  ];
  const conjectures = Object.fromEntries(Array.from({ length: 492 }, (_, i) => ['c' + i, { id: 'c' + i }]));
  const runs: Results['runs'] = [], attempts: Results['attempts'] = [];
  for (const [set, variant, label, n] of [
    ['full', 'base', 'Base agent', 4], ['lite', 'base', 'Base agent', 9],
    ['lite', 'lit', 'Literature', 3], ['lite', 'deep', 'DeepAgent', 3],
  ] as const) {
    for (const [modelKey, model] of models.slice(0, n)) {
      const id = set + '-' + variant + '-' + modelKey;
      const size = set === 'full' ? 492 : 100;
      const accepted = variant === 'base' ? 2 : 4;
      const checker = ['fable51', 'gpt6astra', 'gemini31pro'].includes(modelKey) ? 'comparator' : 'safeverify';
      runs.push({ id, set, budget: set === 'full' ? 50 : 200, variant, model, modelKey,
        label: model + ' · ' + label, attempts: size, accepted, cost: size * 0.125 });
      for (let i = 0; i < size; i++) attempts.push({
        id: id + '-' + i, runId: id, conjectureId: 'c' + i, tokens: 3, cost: 0.125,
        accepted: i < accepted, settlement: i < accepted ? i % 2 ? 'proved' : 'disproved' : null,
        stage: i === 99 && modelKey === 'grok46' ? 'unscored' : checker,
      });
    }
  }
  return { runs, attempts, conjectures, stats: {
    uniqueConjectures: 492, uniqueResolved: 4, attempts: 3468, acceptedAttempts: 50, totalCost: 433.5,
  } };
}

test('OEIS Open separates base agents, budgets, checkers and unscored attempts', () => {
  const all = oeisRuns(fixture());
  const full = oeisRows(all, 'full'), lite = oeisRows(all, 'lite');
  assert.equal(full.length, 4);
  assert.equal(lite.length, 9);
  assert.equal(full[0].score, 2);
  assert.equal(full[0].cost, 61.5);
  assert.match(full[0].setting!, /SafeVerify/);
  assert.match(full[3].setting!, /Comparator/);
  assert.deepEqual(full[0].metrics, { proved: 1, disproved: 1, attempts: 492, unscored: 0, budget: 50, totalTokens: 1476 });
  assert.deepEqual(lite.find(r => r.model === 'Grok 4.6')?.metrics,
    { proved: 1, disproved: 1, attempts: 100, unscored: 1, budget: 200, totalTokens: 300 });
  assert.ok(lite.every(row => row.score === 2));
  const [variants] = oeisVariants(all, () => undefined, '2026-12-17')['oeis-open-lite'];
  assert.equal(variants.rows.length, 6);
  assert.ok(variants.rows.every(row => row.values[0] === 4 && !row.model));
});

test('OEIS Open checks cohorts, costs, task identity and the Lite subset across all runs', () => {
  for (const change of [
    (d: Results) => d.runs.pop(),
    (d: Results) => d.runs.push(d.runs[0]),
    (d: Results) => { d.runs[0].model = 'other'; d.runs[0].label = 'other · Base agent'; },
    (d: Results) => { d.runs[0].budget = 200; },
    (d: Results) => { d.runs[0].accepted++; },
    (d: Results) => { d.runs[0].cost++; },
    (d: Results) => { d.stats.acceptedAttempts--; },
    (d: Results) => { d.stats.totalCost = NaN; },
    (d: Results) => { d.attempts[1].conjectureId = 'c0'; },
    (d: Results) => { d.attempts.at(-1)!.conjectureId = 'c100'; },
    (d: Results) => { d.attempts[0].runId = 'missing'; },
    (d: Results) => { d.attempts[1].id = d.attempts[0].id; },
    (d: Results) => { d.attempts[2].tokens = -1; },
    (d: Results) => { d.attempts.pop(); d.stats.attempts--; d.stats.totalCost -= 0.125; },
  ]) {
    const data = fixture();
    change(data);
    assert.throws(() => oeisRuns(data), /OEIS Open/);
  }
});

test('OEIS Open rejects unverified solutions and a silent change of checker', () => {
  for (const stage of ['unscored', 'compile_submission', 'safeverify_timeout', 'comparator', 'new_checker']) {
    const d = fixture();
    d.attempts[0].stage = stage;
    assert.throws(() => oeisRuns(d), /OEIS Open/);
  }
  const d = fixture();
  d.attempts[0].settlement = null;
  assert.throws(() => oeisRuns(d), /OEIS Open/);
  const switched = fixture();
  for (const a of switched.attempts.slice(0, 492)) a.stage = 'comparator';
  assert.throws(() => oeisRuns(switched), /verifier/);
});

test('OEIS Open preserves large run totals and reports costs per run', () => {
  const d = fixture();
  d.attempts[0].tokens = 10_123_123_123;
  const row = oeisRows(oeisRuns(d), 'full')[0];
  const board = oeisOpen('full');
  assert.equal(board.costPer, 'run');
  assert.equal(scoreValues(row, false, board.exactMetrics).metrics.totalTokens, 10_123_124_596);
  assert.equal(row.tokens, undefined);
});
