import assert from 'node:assert/strict';
import test from 'node:test';
import { rankTraining, readTraining, recipeRow, type Performance } from '../../leaderboards/game-autoresearch-bench-compute.ts';
import legacy from '../../leaderboards/game-autoresearch-bench.ts';

test('Game Autoresearch keeps per-recipe spending separate from failed trials and completion scores', () => {
  const budget = { model: 'A', cell: 'Short', budgetUsd: 2, spentUsd: 0, researchHours: 1.5 };
  const trial = { ...budget, broken: false, multiplier1h: 3, lo8: 8, hi8: 11, curve: [{ hours: 8, elo: 10 }],
    seedMultipliers: [2, 4.5], finals1h: [5, 9] };
  const failed = { ...budget, broken: true, multiplier1h: null, curve: [], seedMultipliers: [], finals1h: [] };
  const row = (x: Parameters<typeof recipeRow>[0]) => recipeRow(x, v => v * 2, name => name === 'A' ? 'a' : undefined);
  assert.deepEqual(row(trial).values, [2, 0, 1.5, 3, 10, 8, 11, 2.5, 2, 4.5, 5, 9]);
  assert.throws(() => row({ ...trial, finals1h: [5] }), /seeds/);
  assert.throws(() => row({ ...trial, seedMultipliers: [0, 1] }), /seeds/);
  assert.deepEqual(row(failed).values, [2, 0, 1.5]);
  for (const change of [{ spentUsd: NaN }, { spentUsd: -1 }, { model: 'unknown' }, { researchHours: Infinity }]) {
    assert.throws(() => row({ ...trial, ...change }), /recipe costs/);
  }
  assert.throws(() => row({ ...trial, hi8: 9 }), /interval/);
  assert.throws(() => row({ ...failed, multiplier1h: 1 }), /failed recipe/);
});

function fixture(): Performance {
  const reference = Array.from({ length: 10 }, (_, i) => 'Reference ' + i);
  const extra = 'GPT-6.3 Astra';
  const additions = ['Claude Opus 5.6', 'Gemini Helium', 'DeepSeek V4.1 Flash 1214', 'Tencent Hy4', 'DeepSeek V4 Pro'];
  const values = (base: number, next = base) =>
    Object.fromEntries([...reference, ...additions, extra].map(n => [n, n === extra ? next : base]));
  return {
    reference, offset: 0, empty: values(0), starter: values(1, 32),
    pokemon: values(50), generals: values(0), hex: values(0),
    anchors: { poly_empty_starter_gmean: 1, recipe8_starter_gmean: 1, poke_mean_elo: 0, generals_mean_elo: 0, hex_mean_elo: 0 },
    slopes: { poke: 25.37, generals_t: 140, hex: 164.4 },
  };
}

test('Game Autoresearch uses five multipliers and one geometric standard error', () => {
  const rows = rankTraining(fixture());
  assert.equal(rows.length, 16);
  const [best] = rows;
  assert.equal(best.score, 2);
  assert.ok(Math.abs(best.low! - 1) < 1e-12 && Math.abs(best.high! - 4) < 1e-12);
  assert.equal(best.metrics?.polytopiaRecipes, 32);
  assert.equal(best.metrics?.forecasting, undefined);
  assert.equal(rows[1].score, 1);
  assert.equal(legacy.static, 'paper');
  assert.match(legacy.feed, /94a4ffff5e77a95b6aa15d5da60c542150ee949a/);
});

test('Game Autoresearch holds scoring changes and missing or corrupt measurements', () => {
  const extra = 'GPT-6.3 Astra';
  const cases: ((data: Performance) => void)[] = [
    d => { delete d.starter[extra]; }, d => { delete d.hex[extra]; }, d => { delete d.pokemon[extra]; },
    d => { d.generals[extra] = Infinity; }, d => { d.empty[extra] = NaN; },
    d => { d.empty[extra] = 600; }, d => { d.offset = Infinity; },
    d => { d.starter[extra] = -1; }, d => { d.pokemon[extra] = 100; }, d => { d.slopes.poke++; },
    d => { d.reference.pop(); }, d => { d.reference[1] = d.reference[0]; }, d => { d.anchors.hex_mean_elo++; },
    d => { d.generals[d.reference[0]]++; }, d => { d.starter.Other = 1; },
  ];
  for (const change of cases) {
    const data = fixture();
    change(data);
    assert.throws(() => rankTraining(data), /Review Game Autoresearch/);
  }
  assert.throws(() => readTraining(['different formula', 'curve']), /scoring rules/);
});

test('Game Autoresearch preserves the ten-model reference when the tournament expands', () => {
  const d = fixture();
  const model = 'DeepSeek V4.1 Flash 1214';
  d.generals[model] = 140;
  const rows = rankTraining(d);
  assert.equal(rows.find(r => r.model === model)?.metrics?.generals, 2);
  for (const ref of d.reference) assert.equal(rows.find(r => r.model === ref)?.score, 1);
  assert.equal(rows.find(r => r.model === 'GPT-6.3 Astra')?.score, 2);
  const mixed = fixture();
  mixed.anchors.generals_mean_elo = 1071.97;
  assert.throws(() => rankTraining(mixed), /reference means/);
  for (const field of ['empty', 'starter', 'pokemon', 'generals', 'hex'] as const) {
    const x = fixture();
    delete x[field][model];
    x[field]['Replacement'] = 1;
    assert.throws(() => rankTraining(x), /Review Game Autoresearch/);
  }
});
