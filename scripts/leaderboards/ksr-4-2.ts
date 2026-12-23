// KSR 4.2.0 changed GDP.pdf from single-turn, no tools to agentic All-pass v1.1.
// The authors' config/changelog.json explicitly rules out comparison with 4.1.
// Only the KSR consensus has a rank here. Component scores never become independent model runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { KsrComponent, KsrManifest, KsrRow } from './ksr-4-1.ts';
import { fetchJson } from '../lib/util.ts';

const site = 'https://dideass.github.io/ksr-leaderboard/';
const feed = site + 'data/ranking.json';
const edition = '4.2.0';
const methodHash = '9847015e83aa695d55843a308671a83f1713034308ee301dc5026480f4a6abf7';

// The published scoring revision is bt-2026-12-22-gdp-pdf-v1.1-v4.2. The README still describes 4.1.
// Check the observed protocols too. The two releases share their component keys, weights and anchors.
export const anchors = [
  'openai/gpt-6.2-astra',
  'anthropic/claude-fable-5.2',
  'google/gemini-4-neon',
  'moonshot/kimi-k3.1-pro',
  'meta/muse-wonder',
  'xai/grok-4.7',
  'alibaba/qwen3.8-max',
  'deepseek/deepseek-v4.1-flash',
  'thinking-machines/inkling-2-small',
  'amazon/ergo-1.0',
  'stepfun/step-5-preview',
  'nvidia/nemotron-3.5-super-vl',
];
const groups = [['hle_diamond', 'terminal_bench_science', 'critpt_v2', 'aa_omniscience_v11'], ['livebench_reasoning', 'mysterymechanism', 'livebench_data_analysis', 'aa_lcr', 'arc_agi_2', 'gdp_pdf']];
const sourceCounts: Record<string, number> = {
  aa_v5_public_measurements: 1344,
  arc_agi_2_verified_cot: 286,
  livebench_v2_release: 96,
  manual_observations: 0,
  vals_mysterymechanism: 42,
  vals_terminal_science: 54
};
// Title, weight, dimension, benchmark version, protocol, tool mode and source.
export const basket: Record<string, [string, number, string, string, string, string, string]> = {
  aa_lcr: [
    'Artificial Analysis Long Context Reasoning v1.1', 0.05, 'context_reasoning',
    'aa-lcr-v1.1-100x3-2026-09', 'aa-lcr-v1.1-100-questions-3-repeat-no-tools-luna-medium', 'none', 'aa_v5_public_measurements',
  ],
  aa_omniscience_v11: [
    'AA-Omniscience v1.1 — Knowledge & Hallucination', 0.1, 'epistemic_reliability',
    'aa-omniscience-v1.1-3000-2026-10', 'aa-omniscience-v1.1-3000-no-tools', 'none', 'aa_v5_public_measurements',
  ],
  arc_agi_2: [
    'ARC-AGI-2 — Verified CoT, No Tools', 0.1, 'novel_reasoning',
    'official-semi-private-120', 'arc-agi-2-semi-private-120-verified-cot-no-tools', 'none', 'arc_agi_2_verified_cot',
  ],
  critpt_v2: [
    'CritPt v2 — Research Physics', 0.15, 'scientific_reasoning',
    'aa-critpt-v2-70x5-2026-10', 'aa-critpt-v2-70-challenges-code-execution', 'code_execution', 'aa_v5_public_measurements',
  ],
  gdp_pdf: [
    'GDP.pdf v1.1 — AA All-pass', 0.1, 'context_reasoning',
    'aa-gdp-pdf-v1.1-100x5-agentic-2026-12', 'aa-gdp-pdf-v1.1-all-pass-agentic-100x5-gpt6-luna-medium-majority-5', 'agentic', 'aa_v5_public_measurements',
  ],
  hle_diamond: [
    'HLE-Diamond — AA', 0.15, 'scientific_knowledge',
    'aa-hle-diamond-1000-2026-10', 'aa-hle-diamond-1000-no-tools', 'none', 'aa_v5_public_measurements',
  ],
  livebench_data_analysis: [
    'LiveBench 2.0 — Data Analysis', 0.05, 'context_reasoning',
    '2.0-2026-11-06', 'livebench-2-2026-11-06-reasoning-and-data-analysis', 'none', 'livebench_v2_release',
  ],
  livebench_reasoning: [
    'LiveBench 2.0 — Reasoning', 0.1, 'novel_reasoning',
    '2.0-2026-11-06', 'livebench-2-2026-11-06-reasoning-and-data-analysis', 'none', 'livebench_v2_release',
  ],
  mysterymechanism: [
    'MysteryMechanism — Vals', 0.1, 'mathematical_reasoning',
    'vals-mysterymechanism-2026-11', 'vals-mysterymechanism-222-bounded-experiments-agentic', 'agentic', 'vals_mysterymechanism',
  ],
  terminal_bench_science: [
    'Terminal-Bench-Science — Vals', 0.1, 'scientific_reasoning',
    'vals-terminal-bench-science-0.1', 'vals-terminal-bench-science-0.1-agentic', 'agentic', 'vals_terminal_science',
  ],
};

type Component = KsrComponent & { benchmark_version?: string; protocol_hash?: string; tool_mode?: string; source_id?: string };
export type Row42 = Omit<KsrRow, 'components'> & { components: Record<string, Component> };
export type Manifest42 = Omit<KsrManifest, 'governance'> & {
  eligible_observation_count: number;
  data_hash: string;
  snapshot_id: string;
  leaderboard: { representative_policy: string; pairwise_comparisons: number };
  governance: { benchmark_id: string; title: string; status: string; model_count: number }[];
};

const fail = (reason: string): never => {
  throw new Error(`KSR 4.2.0: ${reason}`);
};
const near = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
const names = Object.keys(basket);
const sameKeys = (obj: object, keys: string[]) => Object.keys(obj).length === keys.length && keys.every((key) => Object.hasOwn(obj, key));

// Require each board-only label to keep the same publisher ID. A Base checkpoint has a separate catalog ID.
const labels: Record<string, { entity: string; model: string; setting?: string }> = {
  'GPT-6.3 Astra (Persistent)': { entity: 'openai/gpt-6.3-astra', model: 'gpt-6-3-astra', setting: 'persistent' },
  'NVIDIA Nemotron 3 Ultra 550B A55B': { entity: 'nvidia/nemotron-3-ultra-550b-a55b', model: 'nemotron-3-ultra' },
};

function checkManifest(m: Manifest42) {
  const lb = m.leaderboard;
  if (m.index_version !== edition || m.method_hash !== methodHash || lb.anchor_version !== '2026-12-06-a') fail('edition or scoring revision changed');
  if (!/^[0-9a-f]{64}$/.test(m.data_hash) || m.snapshot_id !== `v${edition}-${methodHash.slice(0, 8)}-${m.data_hash.slice(0, 8)}`) fail('snapshot identity');
  if (!(Date.parse(m.generated_at) >= Date.parse('2026-12-22T15:04:48Z'))) fail('missing or stale publication time');
  if (lb.method !== 'weighted_bradley_terry' || lb.method_ready !== true ||
      lb.missing_policy !== 'no_imputation_no_penalty_no_weight_transfer' ||
      lb.rank_policy !== 'published_score_descending_then_entity_id' ||
      lb.representative_policy !== 'highest_reasoning_effort_then_source_then_date') fail('ranking policy changed');
  for (const list of [lb.requested_anchors, lb.available_anchors]) {
    if (list.length !== anchors.length || anchors.some((id, i) => list[i] !== id)) fail('reference models changed');
  }
  if (m.config_warnings.length || m.unmapped_models.length || !sameKeys(m.sources, Object.keys(sourceCounts))) fail('source list or mapping changed');
  if (!sameKeys(lb.benchmark_participants, names) || m.governance.length !== names.length) fail('basket size changed');
  const counts: Record<string, number> = {};
  for (const key of names) {
    const g = m.governance.find((x) => x.benchmark_id === key);
    const [title, , , , , , source] = basket[key];
    if (!g || g.status !== 'active' || g.title !== title) fail(`changed benchmark ${key}`);
    const count = g!.model_count;
    if (!Number.isInteger(count) || count < 1) fail(`missing observations for ${key}`);
    counts[source] = (counts[source] ?? 0) + count;
  }
  // These are minimum counts from the first complete 4.2.0 publication. A smaller refresh needs review.
  let observations = 0;
  for (const [id, source] of Object.entries(m.sources)) {
    if (source.status !== 'ok' || source.consecutive_failures !== 0 || source.row_count < sourceCounts[id] ||
        source.row_count !== (counts[id] ?? 0)) fail(`failed or incomplete source ${id}`);
    observations += source.row_count;
  }
  if (observations !== m.observation_count || observations !== m.eligible_observation_count) fail('observation count changed');
}

export function ksr42Rows(rows: Row42[], manifest: Manifest42): LeaderboardRow[] {
  if (!Array.isArray(rows) || !manifest?.leaderboard) fail('invalid feed pair');
  checkManifest(manifest);
  const lb = manifest.leaderboard;
  if (rows.length < 393 || rows.length !== lb.row_count || rows.length !== lb.candidate_models) fail('incomplete candidate list');
  const ranked = rows.filter((r) => r.status === 'ranked').sort((a, b) => a.rank! - b.rank!);
  if (ranked.length < 64 || ranked.length !== lb.ranked_count || ranked.length !== lb.ranked_models ||
      ranked.length !== lb.comparison_circle_models || rows.length - ranked.length !== lb.insufficient_count) fail('incomplete ranking');
  if (new Set(rows.map((r) => r.entity_id)).size !== rows.length || new Set(ranked.map((r) => r.display_name)).size !== ranked.length) fail('duplicate identity');
  const refs = ranked.filter((r) => anchors.includes(r.entity_id));
  if (refs.length !== anchors.length) fail('missing ranked reference model');

  for (const r of rows) {
    if (r.as_of !== manifest.generated_at || r.index_version !== edition || r.index_id !== 'KSR') fail('mixed versions or refreshes');
    if (!r.entity_id?.startsWith(r.provider + '/') || !r.display_name?.trim() || r.display_name !== r.display_name.trim()) fail('missing model identity');
    if (r.imputed_weight !== 0 || !sameKeys(r.components, names)) fail('imputed or missing component');
    const observed: string[] = [];
    const dimensions = new Set<string>();
    let weight = 0;
    for (const [key, c] of Object.entries(r.components)) {
      const [title, share, dimension, version, protocol, tools, source] = basket[key];
      if (c.title !== title || c.dimension !== dimension || c.weight !== share || typeof c.observed !== 'boolean') fail(`changed component ${key}`);
      if (!c.observed) {
        if (c.score !== null) fail('unmeasured component has a score');
        continue;
      }
      if (!Number.isFinite(c.score) || c.benchmark_version !== version || c.protocol_hash !== protocol || c.tool_mode !== tools ||
          c.source_id !== source) fail(`changed protocol for ${key}`);
      observed.push(key);
      dimensions.add(dimension);
      weight += share;
    }
    if (r.observed_benchmarks !== observed.length || r.observed_dimensions !== dimensions.size || !near(r.coverage, weight) ||
        !Number.isInteger(r.evidence_families) || r.evidence_families < 0 || r.evidence_families > observed.length) fail('incorrect evidence coverage');
    const matches = refs.filter((a) => a !== r && observed.some((key) => a.components[key].observed)).length;
    if (r.anchor_comparisons !== matches) fail('incorrect shared anchors');
    const eligible = observed.length >= 5 && dimensions.size >= 3 && weight >= 0.4 - 1e-9 && matches >= 2 &&
      groups.every((group) => group.some((key) => observed.includes(key)));
    if (eligible !== (r.status === 'ranked')) fail('rank does not match eligibility');
    if (!eligible && (r.status !== 'insufficient' || r.confidence !== 'insufficient' || r.rank !== null || r.point !== null ||
        r.standard_error !== null || r.ci_low !== null || r.ci_high !== null || r.latent_ability !== null ||
        r.lower !== 0 || r.upper !== 100)) fail('insufficient evidence with a published result');
  }

  let pairs = 0;
  for (const key of names) {
    const count = ranked.filter((r) => r.components[key].observed).length;
    if (count !== lb.benchmark_participants[key]) fail(`incorrect participant count for ${key}`);
    pairs += (count * (count - 1)) / 2;
  }
  if (pairs !== lb.pairwise_comparisons) fail('incorrect comparison count');

  return ranked.map((r, i): LeaderboardRow => {
    const alias = labels[r.display_name];
    if (alias && alias.entity !== r.entity_id) fail('a board alias changed identity');
    const score = r.point!, se = r.standard_error!;
    if (!Number.isFinite(score) || score < 0 || score > 100 || !Number.isFinite(se) || se <= 0 || !Number.isFinite(r.latent_ability)) fail('invalid score');
    if (r.lower !== r.ci_low || r.upper !== r.ci_high || !near(r.lower, Math.max(0, score - 1.96 * se)) ||
        !near(r.upper, Math.min(100, score + 1.96 * se))) fail('invalid 95% interval');
    const prev = ranked[i - 1];
    if (r.rank !== i + 1 || (prev && (prev.point! < score || (prev.point === score && prev.entity_id > r.entity_id)))) fail('invalid rank order');
    if (r.anchor_comparisons !== anchors.length - Number(anchors.includes(r.entity_id))) fail('ranked model lacks an anchor');
    const confidence = r.coverage >= 0.8 && r.observed_benchmarks >= 7 ? 'high' : r.coverage >= 0.5 ? 'medium' : 'low';
    if (r.confidence !== confidence) fail('unexpected confidence band');
    return {
      model: r.display_name,
      ...(alias?.setting ? { setting: alias.setting } : {}),
      score,
      preserveSourceNumbers: true,
      low: r.lower,
      high: r.upper,
      // The model's release is not a run date.
      ...(r.release_date ? { reportedRelease: r.release_date } : {}),
      metrics: {
        publishedRank: r.rank!, scoreSe: se, coverage: Math.round(r.coverage * 100),
        observedBenchmarks: r.observed_benchmarks, observedDimensions: r.observed_dimensions,
        evidenceFamilies: r.evidence_families, anchorComparisons: r.anchor_comparisons, latentAbility: r.latent_ability!,
      },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'ksr-4-2',
  url: site,
  feed,
  aliases: Object.fromEntries(Object.entries(labels).map(([name, v]) => [name, v.model])),
  terms: 'Dideass publishes both KSR aggregate files on GitHub Pages. The repository uses the MIT license. Credit KSR for the index.',
  headline: 'KSR 4.2 estimates win rates against twelve reference models from up to ten benchmarks. GDP.pdf v1.1 now allows offline tools. Scores cannot be compared with KSR 4.1. The bars show 95% confidence intervals.',
  stats: {
    scoreSe: { name: 'Standard error', unit: 'index', better: 'lower', note: 'The standard error KSR reports for its consensus score.' },
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'KSR breaks exact ties by model ID. Adjacent ranks can have overlapping 95% confidence intervals.' },
    coverage: { name: 'Benchmark coverage', unit: '%', better: 'higher', note: 'The percentage of benchmark weight with a measured score.' },
    observedBenchmarks: { name: 'Measured benchmarks', unit: 'count', better: 'higher', note: 'How many of the ten boards in the basket measured the model.' },
    observedDimensions: { name: 'Measured dimensions', unit: 'count', better: 'higher', note: 'How many of the six evidence dimensions those boards cover.' },
    evidenceFamilies: { name: 'Evidence families', unit: 'count', better: 'higher', note: 'The count of evidence families that KSR reports for this model.' },
    anchorComparisons: { name: 'Shared anchors', unit: 'count', better: 'higher', note: 'How many of the twelve anchor models the row meets on a shared board.' },
    latentAbility: { name: 'Latent ability', unit: 'score', better: 'higher', note: 'The Bradley-Terry ability behind the published win rate.' },
  },
  async fetch() {
    const [ranking, manifest] = await Promise.all([
      fetchJson<Row42[]>(feed, { redirect: 'error' }),
      fetchJson<Manifest42>(site + 'data/manifest.json', { redirect: 'error' }),
    ]);
    return ksr42Rows(ranking, manifest);
  },
};
export default board;
