import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://sampsonml.github.io/DiscoverPhysicsLeaderboard/';
const FEED = PAGE + 'data/results.json';
const WORLDS: Record<string, string> = {
  gravity: 'Gravity', yukawa: 'Yukawa', hubble: 'Hubble flow', ether: 'Ether',
  oscillator: 'Oscillator', circle: 'Circle', extra_dimensions: 'Extra dimensions',
  fractional: 'Fractional', dark_matter: 'Dark matter', three_species: 'Three species',
  coulomb: 'Coulomb',
};
const LABELS = new Map([
  ['claude-opus-5-5', 'Claude Opus 5.5'], ['claude-fable-5', 'Claude Fable 5'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5'], ['claude-opus-4-8', 'Claude Opus 4.8'],
  ['claude-opus-4-7', 'Claude Opus 4.7'], ['claude-sonnet-4-6', 'Claude Sonnet 4.6'],
  ['claude-haiku-4-5', 'Claude Haiku 4.5'], ['gpt-5.5', 'GPT-5.5'], ['gpt-5.4', 'GPT-5.4'],
  ['Qwen3-235B-A22B-Instruct-2507-tput', 'Qwen3-235B-A22B-Instruct-2507'],
  ['Llama-3.3-70B-Instruct-Turbo', 'Llama-3.3-70B-Instruct'],
]);
// Paper Tables 2 and 3 describe two breakdowns of the same failed runs.
// Keep these fixed diagnostics independent of subsequent live score changes.
const failures = [
  ['gapLaw', 'Law selection', 6, 9],
  ['gapIntegration', 'Numerical integration', 2, 8],
  ['gapExperiments', 'Discriminating experiments', 8, 1],
  ['gapImplementation', 'Implementation', 5, 0],
  ['gapNoise', 'Signal versus noise', 4, 0],
  ['gapFitting', 'Parameter fitting feedback', 2, 2],
  ['gapStopping', 'Stopping decision', 3, 0],
  ['layerExecution', 'Execution layer', 8, 8],
  ['layerReasoning', 'Reasoning layer', 10, 5],
  ['layerMonitoring', 'Self-monitoring layer', 8, 2],
  ['layerKnowledge', 'Prior knowledge', 3, 5],
  ['layerPerception', 'Perception layer', 1, 0],
] as const;
// Fixed means as printed in Table 1 of https://arxiv.org/html/2605.26087.
// The more specific live identifiers below correspond to the paper's abbreviated
// Qwen3-235B-A22B and Llama-3.3-70B labels. Do not transfer these to other releases.
const paperFields = ['paperExplanation', 'paperNormMse', 'paperPassAt1', 'paperPassAt2',
  'paperPassAt3', 'paperPassAt4', 'paperPassAt5'] as const;
type PaperRow = readonly [boolean, number, number, number, number, number, number, number];
const paper = new Map<string, PaperRow>([
  // Live model id, open weights, explanation, normalized MSE, Pass@1 through Pass@5
  ['claude-opus-4-7', [false, 0.61, 0.01, 26.4, 36.8, 43.1, 47.2, 50.0]],
  ['claude-sonnet-4-6', [false, 0.28, 2.8, 1.8, 3.7, 5.5, 7.2, 9.1]],
  ['claude-haiku-4-5', [false, 0.23, 3.1, 0.0, 0.0, 0.0, 0.0, 0.0]],
  ['gpt-5.5', [false, 0.59, 0.002, 21.7, 27.6, 30.8, 33.7, 36.4]],
  ['gpt-5.4', [false, 0.29, 6.7, 0.9, 1.7, 2.7, 3.6, 4.5]],
  ['gpt-oss-120b', [true, 0.22, 1.6, 0.0, 0.0, 0.0, 0.0, 0.0]],
  ['gpt-oss-20b', [true, 0.14, 0.7, 0.0, 0.0, 0.0, 0.0, 0.0]],
  ['Qwen3-235B-A22B-Instruct-2507-tput', [true, 0.24, 1.0, 1.0, 1.8, 2.7, 3.7, 4.5]],
  ['Qwen3.5-397B-A17B', [true, 0.33, 0.1, 4.5, 7.3, 8.6, 9.1, 9.1]],
  ['Kimi-K2.5', [true, 0.29, 0.8, 2.6, 4.8, 6.8, 8.2, 9.1]],
  ['Llama-3.3-70B-Instruct-Turbo', [true, 0.10, 14.1, 0.0, 0.0, 0.0, 0.0, 0.0]],
]);
const paperNote = 'Table 1 of arXiv 2605.26087 reports this fixed value. The live feed can differ.';
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  paperExplanation: { name: 'Paper explanation score', unit: 'score', better: 'higher', note: paperNote },
  paperNormMse: { name: 'Paper normalized MSE', unit: 'score', better: 'lower', note: paperNote },
  explanation: { name: 'Explanation score', unit: 'score', better: 'higher' },
  explanationSE: { name: 'Explanation standard error', unit: 'score' },
  normMse: { name: 'Normalized MSE', unit: 'score', better: 'lower' },
  normMseUp: { name: 'Normalized MSE upper error', unit: 'score' },
  normMseDown: { name: 'Normalized MSE lower error', unit: 'score' },
  passed: { name: 'Trials passed', unit: 'count', note: 'The trial count differs from the mean pass rate across worlds.' },
};
for (const [k, name] of failures) {
  stats[k] = { name: 'Paper failures in ' + name.toLowerCase(), unit: 'count',
    note: 'Counts for the eleven paper worlds in ' + (k.startsWith('gap') ? 'Table 2' : 'Table 3') + ' of arXiv 2605.26087.' };
}
// Keep the original importer's pass2 through pass5 keys for existing consumers.
const KS = ['1', '2', '3', '4', '5'];
for (const k of KS) {
  stats['paperPassAt'+k] = { name: 'Paper Pass@'+k, unit: '%', better: 'higher', note: paperNote };
  if (k !== '1') stats['pass'+k] = { name: 'Pass@'+k, unit: '%', better: 'higher' };
  stats['pass'+k+'SE'] = { name: 'Pass@'+k+' standard error', unit: '%' };
  stats['pass'+k+'Raw'] = { name: 'Pass@'+k+' raw count', unit: 'count',
    note: 'Numerator of the separate raw fraction out of 22 worlds. The headline uses the simulated mean.' };
}
for (const [k, name] of Object.entries(WORLDS)) {
  parts[k+'Explanation'] = { name: name+' explanation', group: 'World explanation score', unit: 'score', better: 'higher' };
  parts[k+'Error'] = { name: name+' position error', group: 'World geometric position error', unit: 'score', better: 'lower' };
  stats[k+'Trials'] = { name: name+' trials', unit: 'count' };
  stats[k+'SE'] = { name: name+' explanation standard error', unit: 'score' };
  stats[k+'Up'] = { name: name+' position error upper uncertainty', unit: 'score' };
  stats[k+'Down'] = { name: name+' position error lower uncertainty', unit: 'score' };
}
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('discoverphysics: review ' + field);
}
function fields(v: unknown, expected: string[], label: string): asserts v is Record<string, unknown> {
  check(v && typeof v === 'object' && !Array.isArray(v) &&
    Object.keys(v).length === expected.length && expected.every(key => Object.hasOwn(v, key)), label);
}
// The published schema allows absent standard errors and optional raw fractions.
function measured(v: unknown, optional: string[], label: string): asserts v is Record<string, unknown> {
  check(v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(v, 'mean') &&
    Object.keys(v).every(key => key === 'mean' || optional.includes(key)), label);
}
function num(v: unknown, label: string, cap=Infinity): number {
  check(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= cap, label);
  return v;
}
function count(v: unknown, label: string, cap: number, min=0): number {
  const n = num(v, label, cap);
  check(Number.isSafeInteger(n) && n >= min, label);
  return n;
}
function parse(data: unknown): LeaderboardRow[] {
  fields(data, ['metadata','results'], 'document');
  const m = data.metadata;
  fields(m, ['benchmark_version','last_updated','num_worlds','num_seeds','default_rounds_budget','worlds'], 'metadata');
  check(m.benchmark_version === 'new_production_16' && m.num_seeds === 5 && m.default_rounds_budget === 16, 'evaluation settings');
  check(typeof m.last_updated === 'string' && /^\d{4}-\d\d-\d\d$/.test(m.last_updated) &&
    m.last_updated >= '2026-11-07' && Number.isFinite(Date.parse(m.last_updated)) &&
    new Date(m.last_updated).toISOString().slice(0,10) === m.last_updated, 'board update date');
  const worlds = Object.keys(WORLDS);
  check(m.num_worlds === worlds.length && Array.isArray(m.worlds) && m.worlds.length === worlds.length &&
    new Set(m.worlds).size === worlds.length && m.worlds.every(id => Object.hasOwn(WORLDS,id)), 'eleven public worlds');
  check(Array.isArray(data.results) && data.results.length >= 16, 'incomplete board');
  const models = new Set<string>();
  const remaining = new Set(paper.keys());
  const rows = data.results.map((entry: unknown) => {
    fields(entry, ['model','n_trials','passed','passed_total','explanation_score','normalized_mse','pass_at_k','per_world'], 'submission');
    const raw = entry.model;
    check(typeof raw === 'string' && raw.length > 0 && raw.length < 200 && raw === raw.trim(), 'model label');
    const model = LABELS.get(raw) ?? raw;
    const id = model.toLowerCase().replace(/[ ._-]/g, '');
    check(id && !models.has(id), 'duplicate '+model);
    models.add(id);
    const trials = count(entry.n_trials, model+' trials', 110, 1);
    check(entry.passed_total === trials, model+' trial denominator');
    const metrics: Record<string, number> = { passed: count(entry.passed, model+' passes', trials) };
    const e = entry.explanation_score, mse = entry.normalized_mse;
    measured(e, ['se'], model+' explanation');
    measured(mse, ['up','down'], model+' normalized MSE');
    metrics.explanation = num(e.mean, 'explanation', 1);
    if (e.se != null) metrics.explanationSE = num(e.se, 'explanation SE', 1);
    metrics.normMse = num(mse.mean, 'MSE');
    if (mse.up != null) metrics.normMseUp = num(mse.up, 'MSE up');
    if (mse.down != null) metrics.normMseDown = num(mse.down, 'MSE down');
    fields(entry.pass_at_k, KS, 'pass rates');
    let score = 0, previous = 0;
    for (const k of KS) {
      const p = entry.pass_at_k[k];
      measured(p, ['se','raw'], model+' Pass@'+k);
      const mean = num(p.mean, 'pass mean', 100);
      check(mean >= previous, model+' decreasing pass rates');
      previous = mean;
      if (k === '1') score = mean;
      else metrics['pass'+k] = mean;
      if (p.se != null) metrics['pass'+k+'SE'] = num(p.se, 'pass standard error', 100);
      if (p.raw !== undefined) {
        check(typeof p.raw === 'string' && /^(?:[0-9]|1[0-9]|2[0-2])\/22$/.test(p.raw), 'raw world count');
        metrics['pass'+k+'Raw'] = Number(p.raw.split('/')[0]);
      }
      // At k=5 the sample contains the entire seed pool. Lower k uses a simulated mean.
      if (k === '5') {
        const full = metrics.pass5Raw ?? Math.round(mean * 22 / 100);
        check(Math.abs(full * 100 / 22 - mean) <= 0.000051, model+' full seed pool');
      }
    }
    fields(entry.per_world, worlds, model+' public results');
    let nPublic = 0;
    for (const k of worlds) {
      const cell = entry.per_world[k];
      fields(cell, ['n','explanation_score','geom_pos_err'], k);
      nPublic += metrics[k+'Trials'] = count(cell.n, k+' trials', 5, 1);
      const exp = cell.explanation_score, err = cell.geom_pos_err;
      measured(exp, ['se'], k+' explanation');
      measured(err, ['up','down'], k+' position error');
      metrics[k+'Explanation'] = num(exp.mean, k+' explanation', 1);
      if (err.mean !== null) metrics[k+'Error'] = num(err.mean, k+' position error');
      if (exp.se != null) metrics[k+'SE'] = num(exp.se, k+' SE', 1);
      if (err.up != null) metrics[k+'Up'] = num(err.up, k+' upper uncertainty');
      if (err.down != null) metrics[k+'Down'] = num(err.down, k+' lower uncertainty');
    }
    check(nPublic <= trials && trials - nPublic <= 55, model+' public and private trial totals');
    const fixed = paper.get(raw);
    if (fixed) {
      remaining.delete(raw);
      const [, ...means] = fixed;
      paperFields.forEach((key, i) => metrics[key] = means[i]);
    }
    for (const [key, , opus, gpt] of failures) {
      if (raw === 'claude-opus-4-7') metrics[key] = opus;
      if (raw === 'gpt-5.5') metrics[key] = gpt;
    }
    return { model, score, trials, metrics, ...(fixed ? { open: fixed[0] } : {}) };
  });
  // Avoid discarding paper data if the publisher renames or removes a historical row.
  check(remaining.size === 0, 'missing paper models: ' + [...remaining].join(', '));
  return rows;
}
const board: Leaderboard = {
  benchmark: 'discoverphysics', url: PAGE, feed: FEED,
  terms: 'The public project feed reports 22 worlds and details for 11. Fixed paper scores and failure counts come from Tables 1 to 3 of arXiv 2605.26087.',
  headline: 'Pass@1 is the expected percentage of 22 worlds solved with one sample from a pool of five seeds. The project sorts its table by Pass@5.',
  parts, stats,
  chart: { title: 'Explanation score against normalized MSE',
    x: { key: 'normMse', label: 'Normalized MSE', log: true, better: 'lower' },
    y: { key: 'explanation', label: 'Explanation score', better: 'higher' },
    note: 'The project uses a logarithmic horizontal axis. Models in the upper left explain the law and predict the trajectories accurately.' },
  async fetch() {
    const raw = await fetchText(FEED, {}, 1, 45000);
    check(raw.length <= 8_000_000, 'unexpected feed size');
    return parse(JSON.parse(raw));
  },
};
export default board;
