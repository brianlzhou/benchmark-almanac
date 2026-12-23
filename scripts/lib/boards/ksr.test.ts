import test from 'node:test';
import priorErrors from './ksr-4-1-errors.json' with { type: 'json' };
import assert from 'node:assert/strict';
import board, { ksrRows, type KsrRow, type KsrManifest } from '../../leaderboards/ksr-4-1.ts';

// A small KSR feed built in memory: the shape of the published files, with none of their bytes.
const BASKET: [string, string, number, string][] = [
  ['hle_diamond', 'HLE-Diamond — AA', 0.15, 'scientific_knowledge'],
  ['critpt_v2', 'CritPt v2 — Research Physics', 0.15, 'scientific_reasoning'],
  ['terminal_bench_science', 'Terminal-Bench-Science — Vals', 0.1, 'scientific_reasoning'],
  ['gdp_pdf', 'GDP.pdf — AA All-pass, No Tools', 0.1, 'context_reasoning'],
  ['mysterymechanism', 'MysteryMechanism — Vals', 0.1, 'mathematical_reasoning'],
  ['livebench_reasoning', 'LiveBench 2.0 — Reasoning', 0.1, 'novel_reasoning'],
  ['aa_omniscience_v11', 'AA-Omniscience v1.1 — Knowledge & Hallucination', 0.1, 'epistemic_reliability'],
  ['arc_agi_2', 'ARC-AGI-2 — Verified CoT, No Tools', 0.1, 'novel_reasoning'],
  ['livebench_data_analysis', 'LiveBench 2.0 — Data Analysis', 0.05, 'context_reasoning'],
  ['aa_lcr', 'Artificial Analysis Long Context Reasoning v1.1', 0.05, 'context_reasoning'],
];
const hold = (v: number) => Math.min(100, Math.max(0, v));

function row(i: number, measured: number, point: number | null, se = 2.5): KsrRow {
  const components: KsrRow['components'] = {};
  let coverage = 0;
  const dims = new Set<string>();
  BASKET.forEach(([id, title, weight, dimension], n) => {
    const observed = n < measured;
    if (observed) {
      coverage += weight;
      dims.add(dimension);
    }
    // A measured cell keeps the component board's own score. This importer never reads it.
    components[id] = { title, weight, dimension, observed, score: observed ? 50 + n : null };
  });
  const ranked = point !== null;
  return {
    as_of: '2026-12-12T02:07:35+00:00',
    index_id: 'KSR',
    index_version: '4.1.0',
    entity_id: `lab${i}/model-${i}`,
    display_name: `Model ${i}`,
    provider: `lab${i}`,
    release_date: '2026-11-17',
    status: ranked ? 'ranked' : 'insufficient',
    rank: null,
    point,
    ci_low: ranked ? hold(point - 1.96 * se) : null,
    ci_high: ranked ? hold(point + 1.96 * se) : null,
    lower: ranked ? hold(point - 1.96 * se) : 0,
    upper: ranked ? hold(point + 1.96 * se) : 100,
    standard_error: ranked ? se : null,
    latent_ability: ranked ? point / 20 : null,
    coverage: Number(coverage.toFixed(10)),
    observed_benchmarks: measured,
    observed_dimensions: dims.size,
    evidence_families: Math.max(1, dims.size - 1),
    anchor_comparisons: ranked ? (i < 12 ? 11 : 12) : 0,
    imputed_weight: 0,
    confidence: ranked ? (coverage >= 0.8 ? 'high' : 'medium') : 'insufficient',
    components,
  };
}

function feed(count = 60) {
  const ranked: KsrRow[] = [];
  for (let i = 0; i < count; i++) ranked.push(row(i, 9, Number((95 - i * (count === 60 ? 1.25 : 1)).toFixed(6))));
  ranked.sort((a, b) => b.point! - a.point!).forEach((r, i) => (r.rank = i + 1));
  const thin = [row(900, 2, null), row(901, 1, null)];
  // Two identities, one printed name. KSR carries exactly this case today, on a row with no total.
  thin[1].display_name = ranked[0].display_name;
  const ranking = [...ranked, ...thin];
  const manifest: KsrManifest = {
    index_version: '4.1.0',
    method_hash: 'f57d5c46299bf90791c4b5bacf00f3e624c2642d100334276840a8dfbd93a2fd',
    generated_at: '2026-12-12T02:07:35+00:00',
    observation_count: 300,
    config_warnings: [],
    unmapped_models: [],
    sources: { aa: { status: 'ok', consecutive_failures: 0, row_count: 200 }, vals: { status: 'ok', consecutive_failures: 0, row_count: 100 } },
    governance: BASKET.map(([benchmark_id, title]) => ({ benchmark_id, title, status: 'active' })),
    leaderboard: {
      method: 'weighted_bradley_terry',
      anchor_version: '2026-12-06-a',
      method_ready: true,
      missing_policy: 'no_imputation_no_penalty_no_weight_transfer',
      rank_policy: 'published_score_descending_then_entity_id',
      row_count: ranking.length,
      candidate_models: ranking.length,
      ranked_count: ranked.length,
      ranked_models: ranked.length,
      comparison_circle_models: ranked.length,
      insufficient_count: thin.length,
      requested_anchors: ranked.slice(0, 12).map((r) => r.entity_id),
      available_anchors: ranked.slice(0, 12).map((r) => r.entity_id),
      benchmark_participants: Object.fromEntries(BASKET.map(([id]) => [id, ranked.filter((r) => r.components[id].observed).length])),
    },
  };
  return { ranking, manifest };
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

test('KSR keeps the ranked rows, the published interval and the counts beside them', () => {
  const { ranking, manifest } = feed();
  const rows = ksrRows(ranking, manifest);
  assert.equal(rows.length, 60);
  assert.deepEqual(rows[0], {
    model: 'Model 0',
    score: 95,
    low: hold(95 - 1.96 * 2.5),
    high: hold(95 + 1.96 * 2.5),
    metrics: {
      publishedRank: 1,
      scoreSe: 2.5,
      coverage: 95,
      observedBenchmarks: 9,
      observedDimensions: 6,
      evidenceFamilies: 5,
      anchorComparisons: 11,
      latentAbility: 4.75,
    },
  });
  // Rank order, not feed order.
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r.model),
    ['Model 0', 'Model 1', 'Model 2'],
  );
});

test('KSR carries the published score at full precision', () => {
  const { ranking, manifest } = feed();
  const exact = 94.3655191690176;
  const target = ranking.find((r) => r.rank === 1)!;
  target.point = exact;
  target.ci_low = exact - 1.96 * target.standard_error!;
  target.ci_high = exact + 1.96 * target.standard_error!;
  target.lower = target.ci_low;
  target.upper = target.ci_high;
  const first = ksrRows(ranking, manifest)[0];
  assert.equal(first.score, exact);
  assert.equal(first.low, exact - 1.96 * 2.5);
  assert.equal(first.high, exact + 1.96 * 2.5);
});

test('KSR leaves out every model it gives no official rank', () => {
  const { ranking, manifest } = feed();
  const rows = ksrRows(ranking, manifest);
  assert.equal(ranking.filter((r) => r.status !== 'ranked').length, 2);
  assert.equal(rows.length, ranking.length - 2);
  // The thin row that shares a printed name with a ranked model never becomes a second score for it.
  assert.equal(rows.filter((r) => r.model === 'Model 0').length, 1);
});

test('KSR never carries a component board’s score', () => {
  const { ranking, manifest } = feed();
  const rows = ksrRows(ranking, manifest);
  const printed = new Set(BASKET.map(([id]) => id));
  for (const r of rows) {
    for (const key of Object.keys(r.metrics ?? {})) assert.ok(!printed.has(key), `${key} is a component board`);
    assert.equal(r.harness, undefined);
    assert.equal(r.setting, undefined);
    // KSR's "Released" column is the model's release, not a run date.
    assert.equal(r.date, undefined);
  }
  assert.equal(board.parts, undefined);
  assert.equal(board.measures, undefined);
  assert.deepEqual(Object.keys(board.stats ?? {}).filter((k) => printed.has(k)), []);
});

test('KSR rejects a different edition, method or basket', () => {
  for (const change of [
    (f: ReturnType<typeof feed>) => (f.manifest.index_version = '4.2.0'),
    (f: ReturnType<typeof feed>) => (f.ranking[0].index_version = '4.2.0'),
    (f: ReturnType<typeof feed>) => (f.ranking[0].index_id = 'KSR-LITE'),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.method = 'elo'),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.method_ready = false),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.missing_policy = 'impute_mean'),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.rank_policy = 'latent_ability_descending'),
    (f: ReturnType<typeof feed>) => (f.manifest.governance[0].benchmark_id = 'gpqa_diamond'),
    (f: ReturnType<typeof feed>) => (f.manifest.governance[0].title = 'HLE — AA'),
    (f: ReturnType<typeof feed>) => (f.manifest.governance[0].status = 'retired'),
    (f: ReturnType<typeof feed>) => f.manifest.governance.push({ benchmark_id: 'swe_bench', title: 'SWE-bench', status: 'active' }),
    (f: ReturnType<typeof feed>) => (f.ranking[0].components.hle_diamond.weight = 0.2),
    (f: ReturnType<typeof feed>) => (f.ranking[0].components.arc_agi_2.dimension = 'context_reasoning'),
    (f: ReturnType<typeof feed>) => delete (f.ranking[0].components as Record<string, unknown>).aa_lcr,
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.benchmark_participants = { hle_diamond: 60 }),
  ]) {
    const f = copy(feed());
    change(f);
    assert.throws(() => ksrRows(f.ranking, f.manifest), /^Error: KSR 4\.1\.0: /);
  }
});

test('KSR rejects a refresh that did not succeed', () => {
  for (const change of [
    (f: ReturnType<typeof feed>) => (f.manifest.sources.aa.status = 'error'),
    (f: ReturnType<typeof feed>) => (f.manifest.sources.aa.consecutive_failures = 1),
    (f: ReturnType<typeof feed>) => (f.manifest.sources.aa.row_count = 199),
    (f: ReturnType<typeof feed>) => f.manifest.config_warnings.push('coverage check skipped'),
    (f: ReturnType<typeof feed>) => f.manifest.unmapped_models.push('some-model'),
  ]) {
    const f = copy(feed());
    change(f);
    assert.throws(() => ksrRows(f.ranking, f.manifest), /^Error: KSR 4\.1\.0: /);
  }
});

test('KSR rejects counts, anchors and ranks that do not agree', () => {
  for (const change of [
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.row_count = 999),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.candidate_models = 999),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.ranked_count = 59),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.comparison_circle_models = 59),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.insufficient_count = 3),
    (f: ReturnType<typeof feed>) => f.manifest.leaderboard.available_anchors.pop(),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.available_anchors[0] = 'lab99/model-99'),
    (f: ReturnType<typeof feed>) => f.manifest.leaderboard.requested_anchors.forEach((_, i, a) => (a[i] = 'one/lab')),
    (f: ReturnType<typeof feed>) => (f.ranking[0].rank = 99),
    (f: ReturnType<typeof feed>) => (f.ranking.find((r) => r.rank === 1)!.point = 1),
    (f: ReturnType<typeof feed>) => (f.ranking[0].entity_id = f.ranking[1].entity_id),
    (f: ReturnType<typeof feed>) => (f.ranking[0].status = 'provisional'),
    (f: ReturnType<typeof feed>) => f.ranking.splice(12, 48),
  ]) {
    const f = copy(feed());
    change(f);
    assert.throws(() => ksrRows(f.ranking, f.manifest), /^Error: KSR 4\.1\.0: /);
  }
});

test('KSR rejects a blank turned into a number, and a score without its interval', () => {
  for (const change of [
    (f: ReturnType<typeof feed>) => (f.ranking[0].components.aa_lcr.score = 0),
    (f: ReturnType<typeof feed>) => (f.ranking[0].components.hle_diamond.score = null),
    (f: ReturnType<typeof feed>) => (f.ranking[0].components.aa_lcr.observed = true),
    (f: ReturnType<typeof feed>) => (f.ranking[0].coverage = 1),
    (f: ReturnType<typeof feed>) => (f.ranking[0].observed_benchmarks = 10),
    (f: ReturnType<typeof feed>) => (f.ranking[0].observed_dimensions = 3),
    (f: ReturnType<typeof feed>) => (f.ranking[0].imputed_weight = 0.05),
    (f: ReturnType<typeof feed>) => (f.ranking.at(-1)!.point = 10),
    (f: ReturnType<typeof feed>) => (f.ranking.at(-1)!.rank = 61),
    (f: ReturnType<typeof feed>) => (f.ranking[0].ci_high = null),
    (f: ReturnType<typeof feed>) => (f.ranking[0].standard_error = null),
    (f: ReturnType<typeof feed>) => (f.ranking[0].latent_ability = null),
    (f: ReturnType<typeof feed>) => (f.ranking[0].ci_low = f.ranking[0].point! + 1),
    (f: ReturnType<typeof feed>) => (f.ranking[0].upper = f.ranking[0].ci_high! + 1),
    (f: ReturnType<typeof feed>) => ((f.ranking[0].ci_high = f.ranking[0].point! + 1), (f.ranking[0].upper = f.ranking[0].point! + 1)),
    (f: ReturnType<typeof feed>) => (f.ranking[0].point = 101),
  ]) {
    const f = copy(feed());
    change(f);
    assert.throws(() => ksrRows(f.ranking, f.manifest), /^Error: KSR 4\.1\.0: /);
  }
});

test('KSR rejects two ranked rows that print one name', () => {
  const f = copy(feed());
  f.ranking[1].display_name = f.ranking[0].display_name;
  assert.throws(() => ksrRows(f.ranking, f.manifest), /names both/);
});

test('KSR holds its interval inside the score scale', () => {
  const f = copy(feed());
  const last = f.ranking.find((r) => r.rank === 60)!;
  last.point = 1.5;
  last.standard_error = 2;
  last.ci_low = 0;
  last.ci_high = 1.5 + 1.96 * 2;
  last.lower = 0;
  last.upper = last.ci_high;
  const rows = ksrRows(f.ranking, f.manifest);
  assert.equal(rows.at(-1)!.low, 0);
  f.ranking.find((r) => r.rank === 60)!.ci_low = -2.42;
  f.ranking.find((r) => r.rank === 60)!.lower = -2.42;
  assert.throws(() => ksrRows(f.ranking, f.manifest), /95% interval/);
});

test('KSR reads its own two files and nothing else', async (t) => {
  const { ranking, manifest } = feed(87);
  for (const [id, item] of Object.entries(priorErrors.rows)) {
    const r = ranking[item.rank - 1];
    r.entity_id = id;
    r.standard_error = item.snapshot;
    r.lower = r.ci_low = hold(r.point! - item.snapshot * 1.96);
    r.upper = r.ci_high = hold(r.point! + item.snapshot * 1.96);
  }
  const asked: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    asked.push(String(url));
    return new Response(JSON.stringify(String(url).endsWith('manifest.json') ? manifest : ranking));
  });
  const rows = await board.fetch();
  assert.equal(rows.length, 87);
  for (const item of Object.values(priorErrors.rows)) assert.equal(rows[item.rank - 1].metrics?.scoreSe, item.previous);
  assert.deepEqual(asked.sort(), [
    'https://raw.githubusercontent.com/dideass/ksr-leaderboard/0c63da4d4900ef67c6ee1685057fac03ec48abc5/docs/data/manifest.json',
    'https://raw.githubusercontent.com/dideass/ksr-leaderboard/0c63da4d4900ef67c6ee1685057fac03ec48abc5/docs/data/ranking.json',
  ]);
  assert.ok(!asked.some((u) => /artificialanalysis|vals\.ai|arcprize|livebench/.test(u)));
  ranking[13].standard_error! += 1e-9;
  await assert.rejects(board.fetch(), /review archived standard errors/);
});

test('KSR refuses a feed that is not the published pair', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ models: [] })));
  await assert.rejects(board.fetch(), /KSR 4\.1\.0/);
});

test('KSR rejects mixed refreshes, changed policies and impossible coverage', () => {
  for (const change of [
    (f: ReturnType<typeof feed>) => (f.ranking[3].as_of = '2026-12-09T00:00:00Z'),
    (f: ReturnType<typeof feed>) => (f.manifest.method_hash = 'changed'),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.anchor_version = 'new'),
    (f: ReturnType<typeof feed>) => (f.manifest.leaderboard.benchmark_participants.gdp_pdf = 59),
    (f: ReturnType<typeof feed>) => (f.ranking.at(-1)!.status = 'unknown'),
    (f: ReturnType<typeof feed>) => (f.ranking.at(-1)!.standard_error = 1),
    (f: ReturnType<typeof feed>) => (f.ranking[15].anchor_comparisons = 10),
    (f: ReturnType<typeof feed>) => (f.ranking[1].evidence_families = -1),
    (f: ReturnType<typeof feed>) => (f.ranking[3].display_name = ''),
    (f: ReturnType<typeof feed>) => (f.ranking[3].components.gdp_pdf.score = NaN),
  ]) {
    const f = feed();
    change(f);
    assert.throws(() => ksrRows(f.ranking, f.manifest), /^Error: KSR 4\.1\.0: /);
  }
});
