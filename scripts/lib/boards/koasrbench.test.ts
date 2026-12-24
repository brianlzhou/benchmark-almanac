import test from 'node:test';
import assert from 'node:assert/strict';
import { eligibleRuns, voidStoredHeadline } from '../../../src/lib/score-eligibility.ts';
import type { Score } from '../../../src/lib/types.ts';
import board, { parseKoASRBench } from '../../leaderboards/koasrbench.ts';

function fixture() {
  const labels = [
    ['Schift ASR Large', '—', 'API / On-Prem', ''],
    ['Schift ASR SOTA', '~0.5B', 'On-Device · Paid Rollout', ' *(Paid Rollout)*'],
    ['Schift ASR', '~0.5B', 'On-Device ($0.10/hr)', ' *(On-Device)*'],
    ['API', 'API', '$0.27/hr', ''], ['Open', '2.0B', 'Open (약 $0.09/hr)', ''], ['Batch', 'API', '약 $0.36/hr', ''],
    ...Array.from({ length: 7 }, (_, i) => ['Self ' + i, '0.6B', 'Self-hosted', '']),
  ];
  const header = '| 모델 | 크기 | 배포 · 시간당 비용 | 종합 CER | Core+청문회 (35%) | 소음·AEC (20%) | 고유명사 (15%) | 환각 함정 (15%) | 소음 환각률 | 방언 (15%) | 의료 (별도) |';
  const lines = labels.map(([name, size, price, suffix], i) =>
    `| **${name}**${suffix} | ${size} | ${price} | ${i + 1}.00% | 1.00% | 1.00% | 1.00% | 1.00% | 0.0% | 1.00% | 1.00% |`);
  const card = [header, ...lines.reverse(), '', '시간당 비용은 2026-12 공개 API 단가 기준'].join('\n');
  const tracks = Object.fromEntries(Object.keys(board.parts!).filter(k => k.startsWith('tracks_micro_')).map(k => [k.slice(13), 1]));
  const sample = { general_utterances: 4264, domain_addon_utterances: 600 };
  const leaderboard = labels.map(([model, params], i) => ({
    ...sample, rank: i + 1, location: model, model, params, raw_hybrid_cer_total_100: 1,
    koasrbench_v2_4020_no_hearing: { weighted_total_100: 1, weighted_total_100_noloop: 1 },
    koasrbench_v2_4264: {
      benchmark_version: 'v2', mode: 'itn_clean_hybrid_cer', weighted_total_100: 1, weighted_total_100_noloop: i + 1,
      micro_only_total_100: 1, loop_outliers_excluded: 0, nonspeech_hallucination_rate_pct: 0,
      pillars_100: { general_core_35pct: 1, general_core_35pct_noloop: 1, noisy_multivenue_aec_20pct: 1,
        entity_faithfulness_15pct: 1, hallucination_trap_15pct: 1, dialect_pop_15pct: 1, wild_public_hearing: 1 },
      domain_addons: { medical_hospital: 1 }, tracks_hybrid: { ...tracks }, tracks_hybrid_noloop: { ...tracks }, tracks_micro: { ...tracks },
    },
  }));
  return { file: { ...sample, leaderboard, benchmark: 'KoASRBench v2 (fixture)', updated_at: '2026-12-24',
    weights: {}, domain_addons_unmerged: ['medical_hospital'] }, card };
}

test('KoASRBench joins by model, keeps the original Schift release and distinguishes hourly rates from deployment labels', () => {
  const { file, card } = fixture();
  const rows = parseKoASRBench(file, card);
  const byName = (name: string) => rows.find(r => r.model === name)!;
  assert.equal(rows.length, 14);
  const original = byName('Schift Voice');
  assert.deepEqual([original.score, original.metrics?.appCER, original.metrics?.perHour, Object.keys(original.metrics!).length], [6.11, 6.15, 0.1, 62]);
  assert.equal(byName('Schift ASR').metrics?.perHour, 0.10);
  assert.equal(byName('Schift ASR SOTA').metrics?.approxParams, 0.5);
  for (const name of ['Schift ASR SOTA', 'Schift ASR Large']) {
    const row = byName(name);
    assert.deepEqual([row.params, row.metrics?.perHour, row.metrics?.approxPerHour], [undefined, undefined, undefined]);
  }
  assert.equal(byName('API').metrics?.perHour, 0.27);
  assert.equal(byName('Open').metrics?.approxPerHour, 0.09);
  assert.equal(byName('Batch').metrics?.approxPerHour, 0.36);
  assert.ok(rows.every(r => r.cost === undefined));
});

test('KoASRBench rejects changed periods, scopes, prices, duplicate releases, track losses and card disagreements', () => {
  const { file, card } = fixture();
  for (const [a, b] of [['2026-12', '2027-01'], ['Paid Rollout', 'Other'], ['API / On-Prem', 'API'],
    ['$0.10/hr', '$0.11/hr'], ['1.00%', '1.01%'], ['배포 · 시간당 비용', '가격']]) {
    assert.throws(() => parseKoASRBench(file, card.replace(a, b)));
  }
  assert.throws(() => parseKoASRBench({ ...file, general_utterances: 4020 }, card));
  assert.throws(() => parseKoASRBench({ ...file, leaderboard: file.leaderboard.slice(0, 12) }, card));
  const first = file.leaderboard[0];
  assert.throws(() => parseKoASRBench({ ...file, leaderboard: [...file.leaderboard, { ...first, rank: 14, model: 'Schift Voice' }] }, card));
  delete first.koasrbench_v2_4264.tracks_micro.ko_callcenter;
  assert.throws(() => parseKoASRBench(file, card), /track count/);
});

test('Schift Voice stays in history with all its measurements and leaves current ranks and measures intact', () => {
  const { file, card } = fixture();
  const scores: Score[] = parseKoASRBench(file, card).map(row => ({
    benchmark: board.benchmark, model: '', name: row.model, value: row.score, unit: '%', source: 'leaderboard',
    setting: null, harness: null, date: null, metrics: row.metrics, info: { params: row.params },
  }));
  const original = scores.find(s => s.name === 'Schift Voice')!;
  const raw = (s: Score) => [s.benchmark, s.name, s.setting, s.harness, s.value, s.date, null, null, s.metrics, s.info];
  const before = structuredClone(scores);
  const { ranked, parts, historical } = eligibleRuns(scores);
  assert.deepEqual(ranked.map(r => r.name), file.leaderboard.map(r => r.model));
  assert.deepEqual(parts, []);
  assert.deepEqual(historical, [original]);
  assert.deepEqual(scores.filter(r => voidStoredHeadline(raw(r))), [original]);
  assert.equal(original.date, null);
  assert.equal(original.info?.params, 0.5);
  assert.equal(Object.keys(original.metrics!).length, 62);
  assert.deepEqual(scores, before);
  for (const row of [{ ...original, benchmark: 'other' }, { ...original, name: 'Schift Voice Plus' },
    { ...original, setting: 'other' }, { ...original, harness: 'other' }]) {
    assert.equal(voidStoredHeadline(raw(row)), false);
    assert.deepEqual(eligibleRuns([row]), { ranked: [row], parts: [] });
  }
});
