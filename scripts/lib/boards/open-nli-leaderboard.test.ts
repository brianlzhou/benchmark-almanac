import assert from 'node:assert/strict';
import test from 'node:test';
import board, { openNliSets, openNliSnapshot } from '../../leaderboards/open-nli-leaderboard.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';
import { scoreValues } from '../score-precision.ts';
import { begin, observe, review } from '../feed-fields.ts';
import { refreshBoardTables } from '../board-tables.ts';

const day = '2026-12-26';
const id = board.benchmark;
function fixture() {
  const categories = Object.entries(openNliSets).map(([key, text]) => ({
    key, name: board.parts![key] && (board.parts![key] as { name: string }).name, sets: text.split(' '),
  }));
  const keys = categories.flatMap(c => c.sets);
  const values = (names: string[], n: number): Record<string, number> => Object.fromEntries(names.map(k => [k, n]));
  const series = (n: number) => ({ overall: n, cats: values(Object.keys(openNliSets), n), sets: values(keys, n) });
  const models = Array.from({ length: 59 }, (_, i) => {
    const skill = { ...series(-0.0144), temperature: 1.234, raw_overall: -0.1087 };
    const auroc = series(0.8123);
    auroc.sets.seahorse = -0.0331;
    const ece_sets = values(keys, 0.0123);
    const contaminated: Record<string, { raw: number; imputed: number; used: number }> = {};
    if (i < 12) for (const key of ['med', 'nan_nli']) {
      delete ece_sets[key];
      contaminated[key] = { raw: 0.9, imputed: 0.8023, used: 0.8023 };
    }
    return {
      id: 'org/m' + i, name: 'm' + i, org: 'org', params: 8953827840, params_approx: false, ...series(0.8023),
      throughput: 30608.5, throughput_long: 5950.6, speed_bs: 128, dataset_mean: 0.8181,
      ...(i < 44 ? { throughput_shared_n: 2 } : {}), skill, brier_skill: structuredClone(skill), auroc,
      acc_skill: series(0.7377), contaminated,
      calibration: { ece: 0.0411, ece_raw: 0.0509, temperature: 1.234, ece_sets, ece_cats: values(Object.keys(openNliSets), 0.0234),
        bins: [{ bin: 12, n: 100, share: 1, conf: 0.8001, acc: 0.7899 }] },
    };
  });
  return {
    edition: '0.3.6', updated: day, n_sets: 53, skill_method: 'brier_calibrated',
    speed_method: 'speedtest.py v2: pre-tokenized forward pass, bs 128 (halved on OOM), median of 5 timed rounds, ' +
        'idle GPU (short = MNLI pairs); decision models: same rows and batch size, ' +
        'request rendering + tokenization untimed, vendor\'s own batched path',
    contamination_rule: 'flagged cells: min(raw, mean(z-score, kNN-3) imputation from clean cells); sets with < 8 clean models dropped',
    dropped_sets: [] as string[], categories, set_names: Object.fromEntries(keys.map(k => [k, k])), chance: values(keys, 0.5), models,
  };
}

test('OpenNLI keeps the calibrated headline, category accuracy and original decimals separate', () => {
  const feed = JSON.stringify(fixture());
  const { rows, tables } = openNliSnapshot(feed, day);
  assert.equal(rows.length, 59);
  const first = rows[0];
  assert.equal(first.model, 'org/m0');
  assert.equal(first.date, undefined);
  const { score, metrics } = scoreValues(first, false);
  assert.equal(score, -1.44);
  assert.deepEqual(metrics, {
    nli: 80.23, reasoning: 80.23, grounding: 80.23, summarization: 80.23, domain: 80.23,
    categoryMeanAcc: 80.23, datasetMeanAcc: 81.81, accSkill: 73.77, auroc: 81.23, throughput: 30608.5,
    throughputLong: 5950.6, ece: 0.0411, eceRaw: 0.0509, rawBrierSkill: -10.87, temperature: 1.234,
    speedBatchSize: 128, parameterCount: 8953827840, throughputSharedN: 2,
  });
  assert.equal(rows[44].metrics!.throughputSharedN, undefined);
  assert.equal(board.stats!.throughputSharedN.better, undefined);
  assert.equal(board.stats!.auroc.unit, 'index');
  begin();
  observe(board.feed!, feed);
  const audit = review(rows, undefined, new Set());
  assert.ok(audit.fields.includes('throughput_shared_n'));
  assert.ok(!audit.flags.some(f => f.field === 'throughput_shared_n'));
  checkMeasureTables(tables, new Set([id]), new Set());
  assert.deepEqual(tables[id].map(t => t.rows.length), [295, 767, 531, 649, 413, 767, 59, 24]);
  assert.ok(tables[id].every(t => t.rows.every(r => !r.model)));
  const cell = (key: string, setting: string) => tables[id].find(t => t.key === 'opennli-' + key)!.rows.find(r => r.setting === setting)!.values;
  assert.deepEqual(cell('summarization', 'seahorse'), [80.23, -1.44, 73.77, -3.31, 0.0123, 50]);
  assert.equal(cell('reasoning', 'med')[4], null);
  assert.deepEqual(cell('reliability', 'Bin 12'), [100, 100, 80.01, 78.99]);
  assert.deepEqual(cell('contamination', 'med'), [90, 80.23, 80.23]);
});

test('OpenNLI rejects a changed protocol, missing measurements and shifted dataset identities', () => {
  const mutations: ((f: ReturnType<typeof fixture>) => void)[] = [
    f => { f.edition = '0.3.1'; }, f => { f.n_sets = 44; }, f => { f.skill_method = 'accuracy'; },
    f => { f.edition = '0.3.5'; }, f => { f.edition = '0.3.7'; }, f => { f.speed_method += ' revised'; },
    f => { f.contamination_rule = 'raw'; }, f => { f.models[0].throughput_shared_n = 1; },
    f => { f.updated = '2026-12-25'; }, f => { f.dropped_sets.push('cot_nli'); }, f => { f.categories.pop(); },
    f => { f.categories[0].sets[0] = 'mnli_new'; }, f => { f.models.pop(); }, f => { f.models[0] = f.models[1]; },
    f => { f.models[0].throughput_shared_n = 0; }, f => { delete f.models[0].throughput_shared_n; },
    f => { f.models[0].speed_bs = 1.5; }, f => { f.models[0].skill.overall = 0; },
    f => { f.models[0].calibration.temperature = 0.8; }, f => { f.models[0].throughput = NaN; },
    f => { f.models[0].calibration.bins.push(f.models[0].calibration.bins[0]); },
    f => { delete f.models[0].calibration.ece_sets.mnli; }, f => { delete f.models[0].sets.cot_nli; },
    f => { f.models[0].contaminated.med.used = 0.9; }, f => { f.models[0].auroc.sets.mnli = -1.01; },
  ];
  for (const mutate of mutations) {
    const data = fixture();
    mutate(data);
    assert.throws(() => openNliSnapshot(JSON.stringify(data), day), /OpenNLI/);
  }
});

test('OpenNLI fetches one feed and protects earlier, unlisted identities at refresh', async t => {
  const data = fixture();
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, board.feed);
    return Response.json(data);
  });
  const { tables } = await board.fetchWithTables!(() => undefined, day);
  assert.equal(fetch.mock.callCount(), 1);
  const text = JSON.stringify(tables, null, 2);
  data.models[0].id = 'org/replacement';
  data.models[0].name = 'replacement';
  const changed = openNliSnapshot(JSON.stringify(data), day);
  assert.throws(() => refreshBoardTables(text, changed.tables, new Set([id]), new Set()), /changed scope/);
});
