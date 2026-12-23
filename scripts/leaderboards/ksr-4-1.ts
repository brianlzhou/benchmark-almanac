// KSR (Knowledge, Science, Reasoning) publishes one consensus score per model. A weighted Bradley-Terry fit turns
// pairwise outcomes on ten frozen boards into one ability, and the published score is the model's average predicted
// win rate against twelve frozen anchors. KSR reports the index itself; the labs and boards behind the basket do not.
//
// We keep KSR's own index score and the counts it publishes beside it. The component scores in the same feed are the
// results of the ten boards that measured them, so this importer never reads them onto those boards or onto KSR.
// A model with thin evidence appears in the feed with no total, and a blank is never a zero, so those rows are left
// out rather than scored. The edition guard below pins version 4.1.0 and its frozen basket.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import priorErrors from '../lib/boards/ksr-4-1-errors.json' with { type: 'json' };
import { fetchJson } from '../lib/util.ts';

// The live page now publishes a different index. Both files must come
// from the same revision of the authors' last 4.1.0 release.
const revision = '0c63da4d4900ef67c6ee1685057fac03ec48abc5';
const site = 'https://github.com/dideass/ksr-leaderboard/tree/' + revision + '/docs/';
const files = 'https://raw.githubusercontent.com/dideass/ksr-leaderboard/' + revision + '/docs/';
const feed = files + 'data/ranking.json';
const manifestFeed = files + 'data/manifest.json';

/** The edition this importer reads. KSR says scores across revisions are not directly comparable. */
const EDITION = '4.1.0';
const REVISION = 'bt-2026-12-06-diverse-anchors-v4.1';
/** The frozen basket: benchmark id, KSR's own title, its weight and its evidence dimension. */
const BASKET: Record<string, { title: string; weight: number; dimension: string }> = {
  hle_diamond: { title: 'HLE-Diamond — AA', weight: 0.15, dimension: 'scientific_knowledge' },
  critpt_v2: { title: 'CritPt v2 — Research Physics', weight: 0.15, dimension: 'scientific_reasoning' },
  terminal_bench_science: { title: 'Terminal-Bench-Science — Vals', weight: 0.1, dimension: 'scientific_reasoning' },
  gdp_pdf: { title: 'GDP.pdf — AA All-pass, No Tools', weight: 0.1, dimension: 'context_reasoning' },
  mysterymechanism: { title: 'MysteryMechanism — Vals', weight: 0.1, dimension: 'mathematical_reasoning' },
  livebench_reasoning: { title: 'LiveBench 2.0 — Reasoning', weight: 0.1, dimension: 'novel_reasoning' },
  aa_omniscience_v11: { title: 'AA-Omniscience v1.1 — Knowledge & Hallucination', weight: 0.1, dimension: 'epistemic_reliability' },
  arc_agi_2: { title: 'ARC-AGI-2 — Verified CoT, No Tools', weight: 0.1, dimension: 'novel_reasoning' },
  livebench_data_analysis: { title: 'LiveBench 2.0 — Data Analysis', weight: 0.05, dimension: 'context_reasoning' },
  aa_lcr: { title: 'Artificial Analysis Long Context Reasoning v1.1', weight: 0.05, dimension: 'context_reasoning' },
};
const METHOD = 'weighted_bradley_terry';
const MISSING_POLICY = 'no_imputation_no_penalty_no_weight_transfer';
const RANK_POLICY = 'published_score_descending_then_entity_id';
const ANCHORS = 12;
const METHOD_HASH = 'f57d5c46299bf90791c4b5bacf00f3e624c2642d100334276840a8dfbd93a2fd';
const ANCHOR_VERSION = '2026-12-06-a';
/** KSR's intervals are the point plus or minus 1.96 standard errors, held inside the 0 to 100 score scale. */
const Z = 1.96;

export interface KsrComponent {
  title: string;
  weight: number;
  dimension: string;
  observed: boolean;
  score: number | null;
}
export interface KsrRow {
  as_of: string;
  index_id: string;
  index_version: string;
  entity_id: string;
  display_name: string;
  provider: string;
  release_date: string;
  status: string;
  rank: number | null;
  point: number | null;
  ci_low: number | null;
  ci_high: number | null;
  lower: number;
  upper: number;
  standard_error: number | null;
  latent_ability: number | null;
  coverage: number;
  observed_benchmarks: number;
  observed_dimensions: number;
  evidence_families: number;
  anchor_comparisons: number;
  imputed_weight: number;
  confidence: string;
  components: Record<string, KsrComponent>;
}
export interface KsrManifest {
  index_version: string;
  generated_at: string;
  method_hash: string;
  observation_count: number;
  config_warnings: unknown[];
  unmapped_models: unknown[];
  sources: Record<string, { status: string; consecutive_failures: number; row_count: number }>;
  governance: { benchmark_id: string; title: string; status: string }[];
  leaderboard: {
    method: string;
    anchor_version: string;
    method_ready: boolean;
    missing_policy: string;
    rank_policy: string;
    row_count: number;
    ranked_count: number;
    ranked_models: number;
    comparison_circle_models: number;
    insufficient_count: number;
    candidate_models: number;
    requested_anchors: string[];
    available_anchors: string[];
    benchmark_participants: Record<string, number>;
  };
}

const bad = (why: string): never => {
  throw new Error(`KSR ${EDITION}: ${why}`);
};
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

/**
 * KSR's published rows from its own feed, checked against its manifest. Only the models KSR gives an official rank
 * come back: the rest carry no total, and KSR says a blank is not a zero, a penalty or a guess.
 */
export function ksrRows(ranking: KsrRow[], manifest: KsrManifest): LeaderboardRow[] {
  if (!Array.isArray(ranking) || !manifest?.leaderboard) bad('the feed is not the published ranking and manifest');
  const lb = manifest.leaderboard;

  // 1. Edition. A new basket, a new fitting method or a new missing-score policy means a different board.
  if (manifest.index_version !== EDITION) bad(`edition changed to ${manifest.index_version}`);
  if (manifest.method_hash !== METHOD_HASH || lb.anchor_version !== ANCHOR_VERSION) bad('the scoring revision or anchor version changed');
  if (!Number.isFinite(Date.parse(manifest.generated_at))) bad('no publication timestamp');
  if (lb.method !== METHOD || !lb.method_ready) bad(`scoring method changed to ${lb.method}`);
  if (lb.missing_policy !== MISSING_POLICY) bad(`missing-score policy changed to ${lb.missing_policy}`);
  if (lb.rank_policy !== RANK_POLICY) bad(`rank policy changed to ${lb.rank_policy}`);
  if (lb.requested_anchors.length !== ANCHORS || lb.available_anchors.length !== ANCHORS) bad('the anchor set is no longer twelve models');
  if (lb.requested_anchors.join('|') !== lb.available_anchors.join('|')) bad('an anchor model is missing from the fit');
  if (new Set(lb.requested_anchors.map((a) => a.split('/')[0])).size !== ANCHORS) bad('the anchors no longer come from twelve providers');

  // 2. A refresh that failed must never be read as a successful one.
  if (manifest.config_warnings.length || manifest.unmapped_models.length) bad('the build reports configuration warnings or unmapped models');
  for (const [id, s] of Object.entries(manifest.sources))
    if (s.status !== 'ok' || s.consecutive_failures !== 0) bad(`source ${id} did not refresh`);
  if (!near(Object.values(manifest.sources).reduce((n, s) => n + s.row_count, 0), manifest.observation_count, 0))
    bad('the observation count does not add up from its sources');

  // 3. The frozen basket: ten boards, the published weights, and no board above 15%.
  const governed = new Set(manifest.governance.filter((g) => g.status === 'active').map((g) => g.benchmark_id));
  const names = Object.keys(BASKET);
  if (manifest.governance.length !== names.length || governed.size !== names.length || names.some((b) => !governed.has(b))) bad('the benchmark basket changed');
  if (!near(names.reduce((n, b) => n + BASKET[b].weight, 0), 1)) bad('the basket weights no longer sum to 100%');
  for (const g of manifest.governance) if (BASKET[g.benchmark_id]?.title !== g.title) bad(`benchmark ${g.benchmark_id} was retitled`);
  for (const b of names) if (BASKET[b].weight > 0.15 + 1e-12) bad(`benchmark ${b} is weighted above 15%`);
  if (Object.keys(lb.benchmark_participants).length !== names.length) bad('the basket changed between the manifest and the fit');

  // 4. Row counts, against the manifest's own tally.
  if (ranking.length !== lb.row_count || ranking.length !== lb.candidate_models) bad('the feed holds a different number of rows than the manifest counts');
  const ranked = ranking.filter((r) => r.status === 'ranked');
  const thin = ranking.filter((r) => r.status !== 'ranked');
  if (thin.some((r) => r.status !== 'insufficient')) bad('a row carries an unknown status');
  if (ranked.length !== lb.ranked_count || ranked.length !== lb.ranked_models || ranked.length !== lb.comparison_circle_models)
    bad('the ranked rows do not match the manifest');
  if (thin.length !== lb.insufficient_count) bad('the rows without a total do not match the manifest');
  if (new Set(ranking.map((r) => r.entity_id)).size !== ranking.length) bad('a model identity appears twice');
  for (const a of lb.available_anchors) if (!ranked.some((r) => r.entity_id === a)) bad(`anchor ${a} holds no official rank`);

  // 5. Every row carries the whole basket, and a blank stays blank.
  for (const r of ranking) {
    if (r.index_id !== 'KSR' || r.index_version !== EDITION) bad(`row ${r.entity_id} carries edition ${r.index_version}`);
    if (r.as_of !== manifest.generated_at) bad('the ranking and manifest refer to different refreshes');
    if (!r.display_name?.trim() || !r.entity_id?.trim() || r.display_name !== r.display_name.trim()) bad('invalid model label');
    if (!Number.isInteger(r.evidence_families) || r.evidence_families < 0 || r.evidence_families > r.observed_benchmarks)
      bad('invalid evidence count');
    if (r.imputed_weight !== 0) bad(`row ${r.entity_id} carries imputed weight`);
    const keys = Object.keys(r.components);
    if (keys.length !== names.length || keys.some((k) => !Object.hasOwn(BASKET, k))) bad(`row ${r.entity_id} does not carry the frozen basket`);
    for (const [b, c] of Object.entries(r.components)) {
      if (typeof c.observed !== 'boolean' || !Number.isFinite(c.weight)) bad('invalid component');
      if (!near(c.weight, BASKET[b].weight) || c.dimension !== BASKET[b].dimension || c.title !== BASKET[b].title)
        bad(`benchmark ${b} changed its weight, dimension or title`);
      if (!c.observed && c.score !== null) bad(`row ${r.entity_id} carries a score for an unmeasured ${b}`);
      if (c.observed && !Number.isFinite(c.score)) bad(`row ${r.entity_id} is marked measured on ${b} with no score`);
    }
    const measured = Object.entries(r.components).filter(([, c]) => c.observed);
    if (measured.length !== r.observed_benchmarks) bad(`row ${r.entity_id} miscounts its measured benchmarks`);
    const dimensions = new Set(measured.map(([b]) => BASKET[b].dimension));
    if (dimensions.size !== r.observed_dimensions) bad(`row ${r.entity_id} miscounts its dimensions`);
    if (!near(measured.reduce((n, [b]) => n + BASKET[b].weight, 0), r.coverage)) bad(`row ${r.entity_id} miscounts its coverage`);
  }
  for (const b of names) {
    const count = ranked.filter((r) => r.components[b].observed).length;
    if (lb.benchmark_participants[b] !== count) bad('the measured model counts no longer match the manifest');
  }
  // A thin row has no total at all. KSR sends it to the page with sort placeholders, never a score.
  for (const r of thin)
    if (r.rank !== null || r.point !== null || r.ci_low !== null || r.ci_high !== null || r.latent_ability !== null || r.standard_error !== null) bad(`row ${r.entity_id} has no official rank but carries a score`);

  // 6. Ranks, scores and intervals.
  const order = [...ranked].sort((a, b) => a.rank! - b.rank!);
  for (let i = 0; i < order.length; i++) {
    const r = order[i];
    if (r.observed_benchmarks < 5 || r.observed_dimensions < 3 || r.coverage < 0.4 - 1e-9) bad('insufficient coverage for a rank');
    const anchor = lb.available_anchors.includes(r.entity_id);
    if (r.anchor_comparisons !== ANCHORS - Number(anchor)) bad('anchor comparisons must exclude the model itself');
    if (r.rank !== i + 1) bad('the published ranks are not contiguous');
    if (!Number.isFinite(r.point!) || r.point! < 0 || r.point! > 100) bad(`row ${r.entity_id} publishes a score outside 0 to 100`);
    if (!Number.isFinite(r.standard_error!) || r.standard_error! < 0) bad(`row ${r.entity_id} publishes no standard error`);
    if (!Number.isFinite(r.latent_ability!)) bad(`row ${r.entity_id} publishes no latent ability`);
    if (!Number.isFinite(r.ci_low!) || !Number.isFinite(r.ci_high!)) bad(`row ${r.entity_id} publishes no interval`);
    if (!(r.ci_low! <= r.point! && r.point! <= r.ci_high!)) bad(`row ${r.entity_id} publishes an interval that misses its score`);
    if (r.lower !== r.ci_low || r.upper !== r.ci_high) bad(`row ${r.entity_id} publishes two different intervals`);
    const hold = (v: number) => Math.min(100, Math.max(0, v));
    if (!near(r.ci_high!, hold(r.point! + Z * r.standard_error!), 1e-6) || !near(r.ci_low!, hold(r.point! - Z * r.standard_error!), 1e-6))
      bad(`row ${r.entity_id} no longer reports a 95% interval around its score`);
    if (i && order[i - 1].point === r.point && order[i - 1].entity_id > r.entity_id) bad('tie order changed');
    if (i && order[i - 1].point! < r.point!) bad('the published ranks do not follow the published scores');
  }

  // 7. One name, one model. KSR's display name is a label, not its identity, and the catalog matches on the name,
  // so two ranked rows that share a name would be read as one model. KSR's own duplicate today is a thin row.
  const seen = new Map<string, string>();
  for (const r of ranked) {
    const other = seen.get(r.display_name);
    if (other) bad(`"${r.display_name}" names both ${other} and ${r.entity_id}`);
    seen.set(r.display_name, r.entity_id);
  }

  // KSR's "Released" column is the model's release, not the day it was scored, so no run date goes on a row.
  return order.map(
    (r): LeaderboardRow => ({
      model: r.display_name,
      score: r.point!,
      low: r.ci_low!,
      high: r.ci_high!,
      metrics: {
        publishedRank: r.rank!,
        scoreSe: r.standard_error!,
        coverage: r.coverage * 100,
        observedBenchmarks: r.observed_benchmarks,
        observedDimensions: r.observed_dimensions,
        evidenceFamilies: r.evidence_families,
        anchorComparisons: r.anchor_comparisons,
        latentAbility: r.latent_ability!,
      },
    }),
  );
}

const board: Leaderboard = {
  benchmark: 'ksr-4-1',
  url: site,
  feed,
  terms: `The MIT-licensed repository dideass/ksr-leaderboard publishes the site and its two JSON files. Credit KSR for the index. Scoring revision ${REVISION}.`,
  headline: 'KSR 4.1.0 is the 12 December 2026 snapshot. KSR fits a model’s results across ten boards and estimates its average win rate against a fixed set of twelve reference models. Each reference model skips its own comparison. The bars show 95% confidence intervals. For 15 standard errors, the last digit comes from the public table read on 22 December.',
  stats: {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'KSR breaks exact ties by model ID. Adjacent ranks can have overlapping 95% confidence intervals.' },
    coverage: { name: 'Benchmark coverage', unit: '%', better: 'higher', note: 'The share of the frozen weight budget the model has a measured score on.' },
    observedBenchmarks: { name: 'Measured benchmarks', unit: 'count', better: 'higher', note: 'How many of the ten boards in the basket measured the model.' },
    observedDimensions: { name: 'Measured dimensions', unit: 'count', better: 'higher', note: 'How many of the six evidence dimensions those boards cover.' },
    evidenceFamilies: { name: 'Evidence families', unit: 'count', better: 'higher', note: 'A count KSR prints beside each row without defining it.' },
    anchorComparisons: { name: 'Shared anchors', unit: 'count', better: 'higher', note: 'How many of the twelve anchor models the row meets on a shared board.' },
    latentAbility: { name: 'Latent ability', unit: 'score', better: 'higher', note: 'The Bradley-Terry ability behind the published win rate.' },
  },
  exactMetrics: ['publishedRank', 'scoreSe', 'observedBenchmarks', 'observedDimensions', 'evidenceFamilies', 'anchorComparisons'],
  async fetch() {
    const [ranking, manifest] = await Promise.all([fetchJson<KsrRow[]>(feed), fetchJson<KsrManifest>(manifestFeed)]);
    const rows = ksrRows(ranking, manifest);
    // These 15 standard errors differ in the final stored digit between
    // the public page read on 22 December and the authors' repository.
    // Keep the previous values only for the exact model, rank and decimal.
    for (const [id, entry] of Object.entries(priorErrors.rows)) {
      const published = ranking.find(r => r.entity_id === id);
      const row = rows[entry.rank - 1];
      if (!row?.metrics || published?.rank !== entry.rank || published.standard_error !== entry.snapshot ||
          published.display_name !== row.model || Math.abs(entry.previous - entry.snapshot) > 2e-14)
        bad('review archived standard errors');
      row.metrics!.scoreSe = entry.previous;
    }
    return rows;
  },
};
export default board;
