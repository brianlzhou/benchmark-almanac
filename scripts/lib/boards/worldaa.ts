import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { jsonAt, nextFlight, text } from '../html.ts';

type Model = { id: string; name: string; org: string; variant: string | null };
type Board = {
  column: string; tier: string; name: string; protocols: string[]; indexMetrics: { key: string; max: number }[];
  rows: { modelId: string; values: Record<string, number> }[];
};
type Data = {
  models: Model[]; boards: Board[];
  indexMethod: { version: string; benchmarkWeights: Record<string, number>; defaultCoverageWeight: number };
};
type Capability = {
  sources?: string[]; sourceIds?: string[]; weights: unknown; scoreGroup?: string;
  models: { modelId: string; model: string; score: number | null; displayRank: number | null; observed: number; required: number }[];
};
type Highlight = {
  benchmarks: number; eligible: number; method: string;
  rows: (Pick<Model, 'id' | 'name'> & { rank: number; score: number; mean: number; measured: number })[];
};
type Cell = { column: string; tier: string; weight: number; score: number };
const tiers = ['T1', 'T2', 'T3', 'T4'];
const abilities = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'];
const originalIds = [
  'hy-embodied', 'minimax-h3', 'gpt6-astra', 'qwen38-27b', 'claude-fable52', 'lingbot-world', 'pi05', 'seedance25',
  'matrix-game35', 'openwam-alpha', 'cosmos3-edge', 'cosmos3-nano', 'cosmos3-super', 'wan22-a14b', 'kimi-k31-pro',
  'minimax-m31-flash', 'deepseek-v41-flash', 'vpp2', 'internw0-delta', 'muse-video',
];

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('WorldAA: review ' + what);
}
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const valid = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100;

function read<T>(html: string, marker: string) {
  const from = html.indexOf(marker);
  check(from >= 0 && from === html.lastIndexOf(marker), marker);
  return jsonAt<T>(html, from + marker.length);
}

// The public chart calculates its three indices in the browser. Read only JSON.
// Pin the publisher's filtering, scales, weights, eligibility and display rules.
function method(html: string, data: Data, boards: Board[]) {
  const scope = (start: string, end: string) => {
    const from = html.indexOf(start), to = html.indexOf(end, from + start.length);
    check(from >= 0 && from === html.lastIndexOf(start) && to > from, start);
    return html.slice(from, to);
  };
  const rules = [
    scope('const mwExcludedColumns=', 'const mwExcludedProtocols='),
    scope('// Ranked views share', 'const MW_BENCHMARK_PRESENTATION='),
    scope('function mwBenchPercentage(', 'function MWScoreTable('),
    scope('function MWRankedTask(', 'function MWRankedBenchmark('),
    scope('const mwCapabilityView=', 'function MWCapabilitySubsetMap('),
    scope('function mwWorldIndex(', 'function mwPreferenceIcon('),
    scope('function MWWorldIndex(', 'function MWHomeOverview('),
    data.indexMethod, boards.map(b => [b.column, b.tier, b.name, b.protocols, b.indexMetrics]),
  ];
  check(boards.length === 24 && digest(rules) === '133ccb719867186933f4c57e846f3805588e876ab6daeb208798a47424d9dd0f', 'index methodology');
}

// Match mwBenchPercentage, including the one published I2V-only WorldModelBench result.
// Missing components contribute no value. No imputed zero enters the observed mean.
export function benchmarkScore(metrics: Board['indexMetrics'], values: Record<string, number>) {
  const scores: number[] = [];
  for (const { key, max } of metrics) {
    if (!Object.hasOwn(values, key)) continue;
    const value = values[key];
    check(Number.isFinite(value) && Number.isFinite(max) && max > 0 && value >= 0 && value <= max, key + ' scale');
    scores.push(100 * value / max);
  }
  check(scores.length > 0, 'empty benchmark');
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

// Preserve the chart's operation order. Round only after the default 50/50 weighting.
export function worldIndex(cells: Cell[], totalWeight: number) {
  const mass = cells.reduce((sum, cell) => sum + cell.weight, 0);
  check(cells.length >= 4 && new Set(cells.map(c => c.column)).size === cells.length &&
    cells.every(c => valid(c.score) && Number.isFinite(c.weight) && c.weight > 0) &&
    Number.isFinite(totalWeight) && totalWeight >= mass, 'index coverage');
  const weighted = cells.reduce((sum, cell) => sum + cell.weight * cell.score, 0);
  const specialization = weighted / mass, versatility = weighted / totalWeight;
  return { balanced: 0.5 * specialization + 0.5 * versatility,
    specialization: Number(specialization.toFixed(1)), versatility: Number(versatility.toFixed(1)) };
}

export function worldAaRows(html: string, home: string): LeaderboardRow[] {
  check(html.includes('<title>WorldAA · Artificial Analysis</title>') &&
    home.includes('id="leaderboard"') && text(home).includes('Overall Model Leaderboard'), 'source');
  const data = read<Data>(html, 'const MW_RANKED=');
  const { benchmarkWeights: weights } = data.indexMethod;
  const excluded = new Set(['wan22-5b', 'dreamdojo', 'gemini-robotics-er2', 'dreamzero-droid']);
  const models = data.models.filter(m => !excluded.has(m.id));
  const names = new Map(models.map(m => [m.id, m.name]));
  check(names.size === models.length && new Set(names.values()).size === names.size &&
    models.every(m => m.id && m.org && m.name && m.name.trim() === m.name), 'model identities');
  const selected = data.boards.filter(b => !['K', 'T', 'AF', 'N'].includes(b.column) &&
    b.rows.some(r => !excluded.has(r.modelId) && Object.values(r.values).some(Number.isFinite)));
  method(html, data, selected);
  const totalWeight = selected.reduce((sum, b) => sum + weights[b.column], 0);
  const inputs = new Map(models.map(m => [m.id, [] as Cell[]]));
  const evidence = new Map(models.map(m => [m.id, [] as unknown[]]));
  for (const b of selected) {
    const seen = new Set<string>();
    for (const { modelId: id, values } of b.rows) {
      if (excluded.has(id)) continue;
      check(names.has(id) && !seen.has(id), b.column + ' participant');
      seen.add(id);
      const partial = id === 'lingbot-world' && b.column === 'P';
      check(partial || b.indexMetrics.every(m => Object.hasOwn(values, m.key)), b.column + ' incomplete input');
      const score = benchmarkScore(b.indexMetrics, values);
      inputs.get(id)!.push({ column: b.column, tier: b.tier, weight: weights[b.column], score });
      evidence.get(id)!.push([b.column, b.indexMetrics.map(m => values[m.key] ?? null)]);
    }
  }
  const eligible = models.filter(m => inputs.get(m.id)!.length >= 4);
  const metrics = new Map(eligible.map(m => [m.id, {} as Record<string, number>]));
  const coverage = read<{ displayModelIds: string[]; catalogModelIds: string[] }>(html, 'const MW_CAPABILITY_COVERAGE=');
  check(coverage.catalogModelIds.length === names.size && models.every(m => coverage.catalogModelIds.includes(m.id)) &&
    coverage.displayModelIds.length === eligible.length &&
    eligible.every(m => coverage.displayModelIds.includes(m.id)), 'published model coverage');

  // Capabilities are published scores. A partially observed group cannot become a complete score.
  const caps = read<{ abilities: Record<string, Capability> }>(html, 'const MW_CAPABILITY_SCORES=');
  const c5 = read<{ groups: Record<string, Capability> }>(html, 'const MW_C5_SUBGROUPS=');
  check(Object.keys(caps.abilities).join() === abilities.join(), 'capability set');
  const panels = [...Object.values(caps.abilities), c5.groups.physical_understanding, c5.groups.physical_generation];
  const rules = panels.map(p => [p.scoreGroup, p.sources ?? p.sourceIds, p.weights]);
  check(digest(rules) === '207ab7a8b0a606416aa9efc54df4561766b7f0019986376b97c5acf827e90801', 'capability methodology');
  for (const key of [...abilities, 'C5U']) {
    const panel = key === 'C5U' ? c5.groups.physical_understanding : caps.abilities[key];
    const seen = new Set<string>();
    const count = (panel.sources ?? panel.sourceIds)!.length;
    const ranked = panel.models.flatMap(r => r.score === null ? [] : [r.score]).sort((a, b) => b - a);
    for (const { modelId: id, model, score, displayRank, observed, required } of panel.models) {
      check(names.has(id) && model === names.get(id) && !seen.has(id), key + ' participant');
      check(required === count && Number.isInteger(observed) && observed >= 0, key + ' fields');
      seen.add(id);
      if (score === null) {
        check(displayRank === null && observed < required, key + ' incomplete result');
        continue;
      }
      check(valid(score) && displayRank === ranked.indexOf(score) + 1 &&
        observed === required && required > 0 && metrics.has(id), key + ' published score');
      metrics.get(id)![key === 'C5' ? 'C5G' : key] = score;
    }
    if (key !== 'C5U') check(seen.size === models.length, key + ' coverage');
  }

  const generation = c5.groups.physical_generation.models;
  check(new Set(generation.map(r => r.modelId)).size === generation.length &&
    generation.length === [...metrics.values()].filter(m => m.C5G != null).length &&
    generation.every(r => r.score === metrics.get(r.modelId)?.C5G), 'physical generation');

  // Require the reviewed cells even when the publisher adds new entrants.
  const identities = new Map(models.map(m => [m.id, [m.name, m.org, m.variant]]));
  const prior = originalIds.map(id => [id, identities.get(id), evidence.get(id), metrics.get(id)]);
  check(digest(prior) === '02e8bc26f09700953edd7407801f1629980551f7396b845ffefaba1ea6d3bcc1', 'existing measurements');

  // The public homepage independently serializes the top five in each task tier.
  const highlights = read<Record<string, Highlight>>(nextFlight(home), '"tierHighlights":');
  check(Object.keys(highlights).join() === tiers.join(), 'tier set');
  for (const tier of tiers) {
    const fields = selected.filter(b => b.tier === tier);
    const min = Math.max(3, Math.ceil(0.4 * fields.length));
    const candidates = models.map(m => ({ ...m, cells: inputs.get(m.id)!.filter(c => c.tier === tier) }))
      .filter(r => r.cells.length >= min);
    const ranked = candidates.filter(a => candidates.some(b => a.id !== b.id &&
      a.cells.filter(x => b.cells.some(y => y.column === x.column)).length >= 2)).map(row => {
      const mass = row.cells.reduce((sum, c) => sum + c.weight, 0);
      const score = row.cells.reduce((sum, c) => sum + c.score * c.weight, 0) / mass;
      if (metrics.has(row.id)) metrics.get(row.id)![tier] = Number(score.toFixed(2));
      return { ...row, score };
    }).sort((a, b) => b.score - a.score);
    const h = highlights[tier];
    check(h.method === 'weighted-mean' && h.benchmarks === fields.length && h.eligible === ranked.length &&
      h.rows.length === 5 && h.rows.every((r, i) => r.id === ranked[i]?.id && r.name === ranked[i].name &&
        r.rank === i + 1 && r.measured === ranked[i].cells.length && r.score === r.mean &&
        Number.isFinite(r.score) && Math.abs(r.score - ranked[i].score) < 1e-10), tier + ' highlights');
  }
  const visible = [...home.matchAll(/<li data-model="([^"]+)" data-rank="(\d+)">([\s\S]*?)<\/li>/g)];
  check(visible.length === 5 && visible.every(([, id, rank, label], i) => {
    const item = highlights.T1.rows[i];
    return id === item.id && Number(rank) === item.rank &&
      text(label).endsWith(item.name + ' ' + item.score.toFixed(2));
  }), 'visible T1 scores');
  return eligible.map(({ id, name }) => {
    const cells = inputs.get(id)!;
    const { balanced, specialization, versatility } = worldIndex(cells, totalWeight);
    return { model: name, balanced, metrics: { specialization, versatility, measured: cells.length, ...metrics.get(id) } };
  }).sort((a, b) => b.balanced - a.balanced).map(({ model, balanced, metrics }) => ({
    model, setting: 'Balanced', score: Number(balanced.toFixed(1)), metrics,
  }));
}

type Stored = [string, string, string | null, string | null, number, unknown, unknown, unknown, Record<string, number>];

// The original capture cannot protect entrants added later. Compare both listed
// and unlisted rows against the last successful sync before replacing either.
export function preserveWorldAa(
  rows: LeaderboardRow[],
  previous: { rows: Stored[]; others?: Stored[] },
  resolve: (name: string) => string | undefined,
) {
  const models = new Map<string, LeaderboardRow>();
  const names = new Map(rows.map(row => [row.model, row]));
  for (const row of rows) {
    const id = resolve(row.model);
    if (!id) continue;
    check(!models.has(id), 'duplicate matched model');
    models.set(id, row);
  }
  const seen = new Set<LeaderboardRow>();
  for (const [lookup, stored] of [[models, previous.rows], [names, previous.others ?? []]] as const) {
    for (const [board, name, setting, harness, score, , , , metrics] of stored) {
      if (board !== 'worldaa') continue;
      const row = lookup.get(name);
      check(row && !seen.has(row) && setting === row.setting && harness === null, 'stored participants');
      check(row.score === score && metrics && Object.entries(metrics).every(([key, value]) =>
        row.metrics?.[key] === value), 'stored scores');
      seen.add(row);
    }
  }
  return rows;
}
