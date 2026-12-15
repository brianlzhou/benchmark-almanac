import { fetchText } from '../lib/util.ts';
import { jsLiteral, jsonAfter } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const site = 'https://zju-omniai.github.io/ProVisE/';
const capabilities: Record<string, string[]> = {
  Perception: ['counting', 'depth', 'orientation', 'size'],
  Understanding: ['relationship', 'perspective', 'mental_modeling', 'grounding'],
  Reasoning: ['multihop', 'prediction', 'feasibility'],
  Interaction: ['affordance', 'navigation', 'trajectory'],
};
const labels: Record<string, string> = {
  counting: 'Counting', depth: 'Depth', orientation: 'Orientation', size: 'Object size',
  relationship: 'Relationship', perspective: 'Perspective', mental_modeling: 'Mental modeling', grounding: 'Spatial grounding',
  multihop: 'Multi-hop', prediction: 'Prediction', feasibility: 'Geometric feasibility',
  affordance: 'Affordance', navigation: 'Navigation', trajectory: 'Trajectory',
};
const tasks = Object.values(capabilities).flat();
const expansion = ['size', 'grounding', 'feasibility'];
const core = tasks.filter(k => !expansion.includes(k));
type Scores = Record<string, number>;
type System = { model: string; protocol: string; protocolKey: string; provisional?: boolean; tasks: Scores };
type Update = { status: string; samples: number; tasks: Scores };
type Correction = { schema_version: string; benchmark_version: string; systems: Record<string, Update>; coreSystems: Record<string, Update> };
type Supplement = { schema_version: string; models: (Update & System & { replaces?: string; configuration: string })[] };

function literal<T>(source: string, key: string): T {
  const mark = 'const ' + key + ' = ';
  const start = source.indexOf(mark);
  if (start < 0) throw new Error('Missing SpatialGen-Bench declaration ' + key);
  return jsLiteral<T>(source, start + mark.length);
}
function validate(scores: Scores, keys: string[], name: string) {
  if (!scores || Object.keys(scores).length !== keys.length ||
      keys.some(k => !Number.isFinite(scores[k]) || scores[k] < 0 || scores[k] > 100)) {
    throw new Error('Incomplete SpatialGen-Bench tasks for ' + name);
  }
}
function verified(block: Update, count: number, keys: string[], name: string) {
  if (block?.status !== 'complete' || block.samples !== count) throw new Error('Partial SpatialGen-Bench run for ' + name);
  validate(block.tasks, keys, name);
  return block.tasks;
}
function forDisplay(value: number) { return Number(value.toFixed(2)); }
function result(row: System, values: Scores, configuration?: string): LeaderboardRow {
  const { model, protocol, protocolKey } = row;
  if (typeof model !== 'string' || !model.trim() || row.provisional ||
      !(protocolKey === 'visual' && protocol === 'Visual Answering' || protocolKey === 'text' && protocol === 'Text Answering')) {
    throw new Error('Unexpected SpatialGen-Bench model or protocol');
  }
  validate(values, tasks, model);
  // The website gives each task one vote. Do not average the four unequal-sized groups.
  const average = (keys: string[]) => keys.reduce((total, k) => total + values[k], 0) / keys.length;
  const metrics: Scores = {};
  for (const [group, members] of Object.entries(capabilities)) metrics[group] = forDisplay(average(members));
  for (const key of tasks) metrics[key] = forDisplay(values[key]);
  const setting = configuration ? protocol + ' (' + configuration + ')' : protocol;
  return { model, setting, score: forDisplay(average(tasks)), metrics };
}
const board: Leaderboard = {
  benchmark: 'spatialgen-bench',
  url: site + '#leaderboard',
  feed: site + 'script.js',
  terms: 'The Zhejiang University authors publish the leaderboard and its corrections on the ProVisE project site. See the site for terms.',
  headline: 'Overall averages all 14 task scores on a 100-point scale. The leaderboard separates text and visual answers and includes the authors’ updated runs.',
  parts: {
    ...Object.fromEntries(Object.keys(capabilities).map(k => [k, { name: k, group: 'Capability' }])),
    ...Object.fromEntries(Object.entries(capabilities).flatMap(([group, keys]) => keys.map(k => [k, { name: labels[k], group }]))),
  },
  async fetch() {
    const source = await fetchText(this.feed, {}, 1);
    const groups = literal<Record<string, string[]>>(source, 'capabilityTaskKeys');
    if (JSON.stringify(groups) !== JSON.stringify(capabilities) ||
        JSON.stringify(literal<string[]>(source, 'expansionTaskKeys')) !== JSON.stringify(expansion) ||
        !source.includes('hasCompleteBenchmark ? meanScore(taskScores) : null') ||
        !source.includes('meanScore(taskKeys.map((key) => model.tasks[key]))') ||
        !source.includes('!replacedSystemKeys.has(expansionSystemKey(model))')) {
      throw new Error('SpatialGen-Bench scoring rules changed');
    }
    const list = source.match(/const baseModels\s*=\s*\[([\s\S]+?)\];/)?.[1]?.replace(/\s/g, '');
    if (list !== 'humanReference,...paperModels,...extraTextModels,...extraVisualModels,...specialistModels,') {
      throw new Error('SpatialGen-Bench changed the model sources');
    }
    const models = ['paperModels', 'extraTextModels', 'extraVisualModels', 'specialistModels'].flatMap(k => literal<System[]>(source, k));
    const updates = jsonAfter<Correction>(await fetchText(site + 'expansion_results.js', {}, 1), 'window.SPATIALGEN_EXPANSION_RESULTS =');
    if (updates.schema_version !== 'spatialgen.homepage_expansion.v2' || updates.benchmark_version !== 'v1.1') {
      throw new Error('SpatialGen-Bench benchmark revision changed');
    }
    const extra = jsonAfter<Supplement>(await fetchText(site + 'supplementary_results.js', {}, 1), 'window.SPATIALGEN_SUPPLEMENTARY_RESULTS =');
    if (extra.schema_version !== 'spatialgen.homepage_supplementary.v1' || !Array.isArray(extra.models)) {
      throw new Error('SpatialGen-Bench supplementary schema changed');
    }
    const replaced = new Set(extra.models.flatMap(row => row.replaces ? [row.replaces] : []));
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const row of models) {
      const id = row.model + '::' + row.protocolKey;
      if (seen.has(id)) throw new Error('Duplicate SpatialGen-Bench run ' + id);
      seen.add(id);
      if (replaced.delete(id)) continue;
      // The published corrections supersede the initial task values in script.js.
      const original = verified(updates.coreSystems[id], 365, core, id);
      const added = verified(updates.systems[id], 105, expansion, id);
      rows.push(result(row, { ...original, ...added }));
    }
    if (replaced.size) throw new Error('SpatialGen-Bench replacement has no original');
    for (const row of extra.models) {
      if (typeof row.configuration !== 'string' || !row.configuration.trim()) throw new Error('Missing SpatialGen-Bench configuration');
      const id = row.model + '::' + row.protocolKey;
      if (seen.has(id) && row.replaces !== id) throw new Error('Unexpected SpatialGen-Bench duplicate ' + id);
      seen.add(id);
      rows.push(result(row, verified(row, 470, tasks, id), row.configuration));
    }
    if (rows.length < 40 || new Set(rows.map(row => row.model + '::' + row.setting)).size !== rows.length) {
      throw new Error('Incomplete or duplicate SpatialGen-Bench leaderboard');
    }
    return rows.sort((a,b) => b.score - a.score);
  },
};
export default board;
