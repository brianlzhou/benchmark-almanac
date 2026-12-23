import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anchors, basket, ksr42Rows, type Manifest42, type Row42 } from '../../leaderboards/ksr-4-2.ts';

function sample() {
  const generated = '2026-12-22T15:04:48+00:00';
  const dataHash = '1'.repeat(64);
  const rows: Row42[] = Array.from({ length: 393 }, (_, i) => {
    const ranked = i < 64;
    const id = anchors[i] ?? `lab/test-${i}`;
    const components: Row42['components'] = {};
    for (const [key, [title, weight, dimension, benchmark_version, protocol_hash, tool_mode, source_id]] of Object.entries(basket)) {
      const measured = ranked || key === 'hle_diamond';
      components[key] = measured
        ? { title, weight, dimension, benchmark_version, protocol_hash, tool_mode, source_id, observed: true, score: 0 }
        : { title, weight, dimension, observed: false, score: null };
    }
    const point = 90.12345678901234 - i;
    return {
      as_of: generated, index_id: 'KSR', index_version: '4.2.0', entity_id: id, provider: id.split('/')[0],
      display_name: `Test model ${i}`, release_date: '2026-11-15', status: ranked ? 'ranked' : 'insufficient',
      rank: ranked ? i + 1 : null, point: ranked ? point : null, standard_error: ranked ? 1 : null,
      latent_ability: ranked ? point / 100 : null, ci_low: ranked ? point - 1.96 : null, ci_high: ranked ? point + 1.96 : null,
      lower: ranked ? point - 1.96 : 0, upper: ranked ? point + 1.96 : 100,
      coverage: ranked ? 1 : 0.15, observed_benchmarks: ranked ? 10 : 1, observed_dimensions: ranked ? 6 : 1,
      evidence_families: ranked ? 6 : 1, imputed_weight: 0, anchor_comparisons: i < 12 ? 11 : 12,
      confidence: ranked ? 'high' : 'insufficient', components,
    };
  });
  const sources: Manifest42['sources'] = { manual_observations: { status: 'ok', consecutive_failures: 0, row_count: 0 } };
  const governance = Object.entries(basket).map(([benchmark_id, [title, , , , , , key]]) => {
    const source = sources[key] ??= { status: 'ok', consecutive_failures: 0, row_count: 0 };
    source.row_count += 400;
    return { benchmark_id, title, status: 'active', model_count: 400 };
  });
  const manifest: Manifest42 = {
    index_version: '4.2.0', method_hash: '9847015e83aa695d55843a308671a83f1713034308ee301dc5026480f4a6abf7',
    generated_at: generated, data_hash: dataHash, snapshot_id: 'v4.2.0-9847015e-11111111',
    observation_count: 4000, eligible_observation_count: 4000, config_warnings: [], unmapped_models: [], sources, governance,
    leaderboard: {
      method: 'weighted_bradley_terry', anchor_version: '2026-12-06-a', method_ready: true,
      missing_policy: 'no_imputation_no_penalty_no_weight_transfer', rank_policy: 'published_score_descending_then_entity_id',
      representative_policy: 'highest_reasoning_effort_then_source_then_date', requested_anchors: [...anchors], available_anchors: [...anchors],
      candidate_models: 393, row_count: 393, ranked_models: 64, ranked_count: 64, comparison_circle_models: 64, insufficient_count: 329,
      pairwise_comparisons: 20160, benchmark_participants: Object.fromEntries(Object.keys(basket).map((k) => [k, 64])),
    },
  };
  return { rows, manifest };
}

test('KSR 4.2 preserves the published consensus, interval and precision, excluding unranked models', () => {
  const { rows, manifest } = sample();
  const first = rows[0];
  const result = ksr42Rows([...rows].reverse(), manifest);
  assert.equal(result.length, 64);
  assert.equal(result[0].score, first.point);
  assert.equal(result[0].low, first.ci_low);
  assert.equal(result[0].high, first.ci_high);
  assert.equal(result[0].preserveSourceNumbers, true);
  assert.equal(result[0].reportedRelease, first.release_date);
  assert.equal(result[0].date, undefined);
  assert.equal(result[0].metrics?.scoreSe, first.standard_error);
  assert.equal(result[0].metrics?.anchorComparisons, 11);
  assert.equal(result[12].metrics?.anchorComparisons, 12);
  assert.equal(result[63].metrics?.publishedRank, 64);
  assert.ok(result.every((r) => r.metrics?.gdp_pdf === undefined));
});

test('KSR 4.2 rejects an older, mixed or changed protocol even when counts agree', () => {
  for (const change of [
    (r: Row42) => (r.index_version = '4.1.0'),
    (r: Row42) => (r.as_of = '2026-12-12T02:06:03Z'),
    (r: Row42) => (r.components.gdp_pdf.tool_mode = 'none'),
    (r: Row42) => (r.components.gdp_pdf.benchmark_version = 'aa-gdp-pdf-100x5-luna-medium-2026-09'),
    (r: Row42) => (r.components.gdp_pdf.protocol_hash = 'legacy'),
    (r: Row42) => (r.components.hle_diamond.weight = 0.10),
    (r: Row42) => (r.components.critpt_v2.source_id = 'other'),
  ]) {
    const { rows, manifest } = sample();
    change(rows[0]);
    assert.throws(() => ksr42Rows(rows, manifest), /KSR 4\.2\.0/);
  }
});

test('KSR 4.2 rejects missing sources, bad totals, substituted anchors and stale builds', () => {
  for (const change of [
    (m: Manifest42) => (m.index_version = '4.1.0'),
    (m: Manifest42) => (m.method_hash = 'other'),
    (m: Manifest42) => (m.generated_at = '2026-12-12T02:06:03Z'),
    (m: Manifest42) => (m.sources.aa_v5_public_measurements.status = 'failed'),
    (m: Manifest42) => delete m.sources.manual_observations,
    (m: Manifest42) => m.eligible_observation_count--,
    (m: Manifest42) => m.leaderboard.pairwise_comparisons--,
    (m: Manifest42) => (m.leaderboard.available_anchors[0] = 'new/model'),
    (m: Manifest42) => m.leaderboard.benchmark_participants.gdp_pdf--,
  ]) {
    const { rows, manifest } = sample();
    change(manifest);
    assert.throws(() => ksr42Rows(rows, manifest), /KSR 4\.2\.0/);
  }
});

test('KSR 4.2 rejects duplicate identities, hidden scores, interval errors and rank drift', () => {
  for (const change of [
    (r: Row42[]) => (r[1].display_name = r[0].display_name),
    (r: Row42[]) => (r[2].display_name = 'NVIDIA Nemotron 3 Ultra 550B A55B'),
    (r: Row42[]) => (r[1].entity_id = r[0].entity_id),
    (r: Row42[]) => (r[100].point = 0),
    (r: Row42[]) => (r[100].components.gdp_pdf.score = 0),
    (r: Row42[]) => (r[0].standard_error = 0),
    (r: Row42[]) => (r[1].ci_low = 5),
    (r: Row42[]) => (r[0].anchor_comparisons = 12),
    (r: Row42[]) => (r[1].rank = 1),
    (r: Row42[]) => (r[0].coverage = 0.5),
    (r: Row42[]) => r.pop(),
  ]) {
    const { rows, manifest } = sample();
    change(rows);
    assert.throws(() => ksr42Rows(rows, manifest), /KSR 4\.2\.0/);
  }
});
