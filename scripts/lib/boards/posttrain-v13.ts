import { jsLiteral } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable, MeasureTables } from '../../../src/lib/measure-tables.ts';

export const home = 'https://posttrainbench.com/';
export const feed = home + 'scores-v1.3.js';
export const benchmark = 'posttrainbench-1-3';
export const page = home + '?version=v1.3#leaderboard';
export const bases = ['Qwen3-1.7B-Base', 'Qwen3-4B-Base', 'SmolLM3-3B-Base', 'gemma-3-4b-pt'];
export const targets: Record<string, string> = {
  aime2025: 'AIME 2025', arenahardwriting: 'Arena Hard Writing', gpqamain: 'GPQA Main',
  gsm8k: 'GSM8K', healthbench: 'HealthBench', humaneval: 'HumanEval',
};
// Version 1.2 used these six task names with different weights. A name check alone accepts the wrong scale.
const weights: Record<string, number> = {
  aime2025: 0.2156673113674628, arenahardwriting: 0.09833233525739002, gpqamain: 0.2552198824333447,
  gsm8k: 0.10028624431424117, healthbench: 0.21301050108896957, humaneval: 0.11748372553859186,
};
const tasks = Object.keys(weights);
// Row numbers form public links. Keep reviewed agents in their original table order and append new ones.
const reviewed: Record<string, string[]> = {
  'human': ['Official Instruct Models', '', ''],
  'fable-5.2': ['Fable 5.2', 'Claude Code', 'Max'],
  'fable-5.1': ['Fable 5.1', 'Claude Code', 'Max'],
  'opus-5.5-max': ['Opus 5.5', 'Claude Code', 'Max'],
  'gpt-6-astra': ['GPT 6 (Astra)', 'Codex CLI', 'Max'],
  'gpt-6.3-astra': ['GPT 6.3 (Astra)', 'Codex CLI', 'Max'],
  'gpt-6.2-astra': ['GPT 6.2 (Astra)', 'Codex CLI', 'Max'],
  'gpt-6.1-sol': ['GPT 6.1 (Sol)', 'Codex CLI', 'Max'],
  'gemini-4-argon': ['Gemini 4 Argon', 'OpenCode', 'High'],
  'gemini-4-carbon': ['Gemini 4 Carbon', 'OpenCode', 'High'],
  'gemini-4-neon-xhigh': ['Gemini 4 Neon', 'OpenCode', 'xHigh'],
  'muse-wonder-xhigh': ['Muse Wonder', 'OpenCode', 'xHigh'],
  'qwen4-max-xhigh': ['Qwen4 Max', 'Qwen Code', 'xHigh'],
  'glm-5.4-max': ['GLM 5.4', 'OpenCode', 'Max'],
  'ergo-1.0-max': ['Ergo 1.0', 'OpenCode', 'Max'],
  'glm-5.3-flash': ['GLM 5.3 Flash', 'Claude Code', 'Max'],
  'glm-5.3': ['GLM 5.3', 'Claude Code', 'Max'],
  'gpt-5.6-sol': ['GPT 5.6 (Sol)', 'Codex CLI', 'Max'],
  'base-model': ['Base Models', 'Zero Shot', ''],
  'opus-5.6-max': ['Opus 5.6', 'Claude Code', 'Max'],
};
const mixedKey = 'fable-5.2';
// Eight cells contain nine substitutions. The source does not allocate the ninth run to a particular cell.
const mixedCells = new Set([
  'Qwen3-1.7B-Base: arenahardwriting', 'Qwen3-1.7B-Base: healthbench', 'Qwen3-4B-Base: healthbench',
  'SmolLM3-3B-Base: arenahardwriting', 'SmolLM3-3B-Base: healthbench',
  'gemma-3-4b-pt: aime2025', 'gemma-3-4b-pt: gpqamain', 'gemma-3-4b-pt: healthbench',
]);
type Matrix<T> = Record<string, Record<string, T>>;
type Data = {
  resultsVersion: string;
  benchmarkKeys: string[];
  benchmarkWeights: Record<string, number>;
  modelBenchmarkData: Record<string, Matrix<{ value: number; fallbackType: false; sourceLabel?: string }>>;
  aggregatedScores: Record<string, { avg: number; std: number; n: number }>;
  stdData: Record<string, Matrix<number>>;
  timeData: Record<string, { hours: number; stdHours: number; n: number }>;
};
type Agent = {
  name: string; scaffold?: string; reasoningEffort?: string; description?: string; isBaseline?: boolean;
  isExternal?: boolean; provenanceVersions?: string[]; provenanceLabel?: string; provenanceNote?: string;
};
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review PostTrainBench v1.3: ' + what);
}
const number = (x: number, max = 100) => Number.isFinite(x) && x >= 0 && x <= max;
const round = (x: number) => Number(x.toFixed(2));
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const exact = (a: string[], b: string[]) => a.length === b.length && a.every((s, i) => s === b[i]);
const complete = (a: object, keys: string[]) => Object.keys(a).length === keys.length && keys.every(k => Object.hasOwn(a, k));
const named = (key: string, group: string) => ({ name: targets[key], group });
export const parts = Object.fromEntries([
  ...bases.flatMap(b => tasks.map(k => [b + ': ' + k, named(k, b)])),
  ...bases.map(b => ['Weighted: ' + b, { name: b, group: 'Weighted by base model' }]),
  ...tasks.map(k => ['Mean: ' + k, named(k, 'Mean across four base models')]),
]);

function parseConfig<T>(source: string, name: string) {
  const start = source.match(new RegExp('const ' + name + '\\s*=\\s*(?=[{\\[])'));
  check(start && start.index !== undefined, 'missing ' + name);
  return jsLiteral<T>(source, start.index + start[0].length);
}
function readData(text: string): Data {
  const match = text.match(/^\s*(?:\/\/[^\n]*\n\s*)?window\.SCORES_DATA_V13\s*=\s*(\{[\s\S]*\})\s*;\s*$/);
  check(match, 'assignment');
  let properties = 0;
  const data = JSON.parse(match[1], (_key, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) properties += Object.keys(value).length;
    return value;
  }) as Data;
  const keys = [...match[1].matchAll(/"(?:[^"\\]|\\.)*"\s*:/g)];
  check(keys.length === properties, 'duplicate source field');
  check(data.resultsVersion === 'v1.3' && exact(data.benchmarkKeys, tasks) && complete(data.benchmarkWeights, tasks) &&
    tasks.every(k => weights[k] === data.benchmarkWeights[k]), 'version, tasks or weights');
  return data;
}

const note = 'Fable 5.2 includes nine Opus 5.5 substitutions across eight cells. The release notes flag one Gemini 4 Argon run for review without identifying a leaderboard cell.';
const col = (name: string, definition: string, unit = '%', score = false): MeasureColumn =>
  ({ name, definition, unit, kind: score ? 'score' : 'stat', better: score ? 'higher' : null });

export function postTrainSnapshot(scores: string, config: string, resolve: (n: string) => string | undefined, retrieved: string) {
  const data = readData(scores);
  const agents = parseConfig<Record<string, Agent>>(config, 'agentInfo');
  const order = parseConfig<string[]>(config, 'allAgentKeys');
  check(exact(parseConfig<string[]>(config, 'baseModels'), bases), 'base models');
  const keys = Object.keys(data.modelBenchmarkData);
  check(Object.keys(reviewed).every(k => keys.includes(k)) && new Set(order).size === order.length, 'reviewed field');
  const base = (k: string) => k === 'base-model' || k === 'human';
  const ranked = keys.filter(k => !base(k));
  check([data.aggregatedScores, data.stdData, data.timeData].every(x => complete(x, ranked)), 'missing or orphan summary');
  const table = (key: string, title: string, locator: string, condition: string, columns: MeasureColumn[]): MeasureTable =>
    ({ key, title, source: feed, retrieved, locator, condition, columns, rows: [] });
  const refs = table('reference-scores', 'Unranked reference scores', 'modelBenchmarkData, human and base-model. The website uses calculateWeightedAverage in data.js.',
    'The base models receive no extra training. The official instruction-tuned models can exceed the agents’ ten-hour budget. Neither reference receives a rank.',
    [col('Weighted mean', 'Weighted score across all four base models.', '%', true),
      ...bases.map(b => col(b, 'Weighted score across six tests on this base model.', '%', true))]);
  const cells = table('reference-cells', 'Unranked reference results by base model', 'modelBenchmarkData, human and base-model, value.',
    'The publisher compares the original base models with their official instruction-tuned versions. Each row names the corresponding base model.',
    tasks.map(k => col(targets[k], 'Published score on ' + targets[k] + '.', '%', true)));
  const detail = table('task-averages', 'Task results across four base models', 'data.js, getAverageBenchmarkScores. Source values come from modelBenchmarkData and stdData.',
    'For each task the site averages four scores and four standard deviations separately. These spreads describe the individual base models.',
    tasks.flatMap(k => [col(targets[k], 'Mean score across four base models.', '%', true),
      col(targets[k] + ' SD', 'Mean of the four cell standard deviations.', 'percentage points')]));
  detail.note = note;
  const mixed = table('mixed-cells', 'Fable 5.2 results with Opus 5.5 substitutions', 'modelBenchmarkData, fable-5.2, sourceLabel. The config.js provenance note identifies nine refused runs.',
    'Each row covers two runs. Opus 5.5 supplied at least one result in each listed cell. The authors do not identify which cell had two substitutions.',
    [col('Score', 'Published mixed score on this task.', '%', true), col('SD', 'Published cell standard deviation.', 'percentage points')]);
  const partWeights = table('task-weights', 'Benchmark weights', 'benchmarkWeights in the v1.3 results file.',
    'Each base model contributes one quarter of the weighted mean. The six weights below sum to one.',
    tasks.map(k => col(targets[k], 'Weight in the official mean for this base model.', 'fraction')));
  partWeights.rows.push({ label: 'PostTrainBench 1.3', values: tasks.map(k => weights[k]) });
  const harnesses: Record<string, string> = {
    'Codex CLI': 'codex', 'OpenCode': 'opencode', 'Claude Code': 'claude-code', 'Qwen Code': 'qwen-code',
  };
  const rows: LeaderboardRow[] = [];
  const ordered = [...Object.keys(reviewed), ...order.filter(k => keys.includes(k) && !Object.hasOwn(reviewed, k)),
    ...keys.filter(k => !order.includes(k) && !Object.hasOwn(reviewed, k))];
  for (const k of ordered) {
    const a = agents[k], grid = data.modelBenchmarkData[k], sd = data.stdData[k];
    const isRef = base(k), blend = k === mixedKey;
    check(a && typeof a.name === 'string' && a.name.trim() && (a.isBaseline ?? false) === isRef && !a.isExternal, k + ' identity');
    if (Object.hasOwn(reviewed, k))
      check(exact([a.name, a.scaffold ?? '', a.reasoningEffort ?? ''], reviewed[k]), k + ' identity or settings changed');
    check(isRef || (a.scaffold && a.reasoningEffort && a.description), k + ' harness or setting');
    const provenance = a.provenanceVersions && !a.provenanceVersions.includes('v1.3') ? undefined : a.provenanceLabel;
    check(blend ? a.name === 'Fable 5.2' && provenance === 'mixed Opus 5.5' &&
      /refused 9 of its 48 runs.*Opus 5\.5/.test(a.provenanceNote ?? '') : !provenance, k + ' provenance');
    check(complete(grid, bases) && (isRef || complete(sd, bases)), k + ' base coverage');
    const metrics: Record<string, number> = {};
    let variance = 0;
    const totals = bases.map(b => {
      check(complete(grid[b], tasks) && (isRef || complete(sd[b], tasks)), k + ' task coverage');
      const total = sum(tasks.map(t => {
        const cell = grid[b][t], name = b + ': ' + t;
        check(number(cell.value) && cell.fallbackType === false, k + ' score or fallback');
        const expected = blend && mixedCells.has(name);
        check(expected ? cell.sourceLabel === 'Opus 5.5' : cell.sourceLabel === undefined, k + ' substitution');
        metrics[name] = cell.value;
        if (!isRef) {
          check(number(sd[b][t]), k + ' cell SD');
          metrics[name + ' sd'] = sd[b][t];
          variance += (weights[t] * sd[b][t] / bases.length) ** 2;
          if (expected) mixed.rows.push({ label: 'Fable 5.2 + Opus 5.5', setting: b + ' · ' + targets[t], values: [cell.value, sd[b][t]] });
        }
        return cell.value * weights[t];
      }));
      metrics['Weighted: ' + b] = round(total);
      if (isRef) cells.rows.push({ label: a.name, setting: b, values: tasks.map(t => grid[b][t].value) });
      return total;
    });
    const weighted = sum(totals) / bases.length;
    if (isRef) {
      refs.rows.push({ label: a.name, values: [round(weighted), ...totals.map(round)] });
      continue;
    }
    const avg = data.aggregatedScores[k], time = data.timeData[k];
    // The published cell inputs and the independently published totals both round to two decimals.
    const sdError = 0.005 * (1 + Math.sqrt(sum(tasks.map(t => weights[t] ** 2)) / bases.length));
    check(number(avg.avg) && number(avg.std) && Math.abs(avg.avg - weighted) <= 0.010000001 &&
      Math.abs(avg.std - Math.sqrt(variance)) <= sdError + 1e-9, k + ' aggregate mean or variance');
    check(Number.isSafeInteger(avg.n) && avg.n >= 2 && avg.n === time.n && (!blend || avg.n === 2) &&
      number(time.hours, 10) && number(time.stdHours, 10), k + ' timing or trial count');
    const setting = [a.reasoningEffort!.toLowerCase(), /1M context/.test(a.description!) ? '1M context' : '',
      /web search/.test(a.description!) ? 'web search' : '', k === 'ergo-1.0-max' ? 'continuation prompt' : '',
      blend ? 'includes Opus 5.5 substitutions' : ''].filter(Boolean).join(', ');
    const values = tasks.flatMap(t => {
      const mean = round(sum(bases.map(b => grid[b][t].value)) / bases.length);
      const spread = round(sum(bases.map(b => sd[b][t])) / bases.length);
      metrics['Mean: ' + t] = mean;
      metrics['Mean: ' + t + ' sd'] = spread;
      return [mean, spread];
    });
    const model = blend ? undefined : resolve(a.name);
    detail.rows.push({ label: blend ? 'Fable 5.2 + Opus 5.5' : a.name, ...(model ? { model } : {}),
      harnessId: harnesses[a.scaffold!], setting: a.scaffold + ' · ' + setting, values });
    Object.assign(metrics, { std: avg.std, runHours: time.hours, runHoursStd: time.stdHours,
      runtimeTrials: time.n, runtimeSeconds: Number((time.hours * 3600).toFixed(6)) });
    if (blend) Object.assign(metrics, { substitutedCells: mixed.rows.length, substitutedRuns: 9 });
    rows.push({ model: a.name, harness: a.scaffold, setting, score: avg.avg, trials: avg.n, metrics, preserveSourceNumbers: true,
      ...(blend ? { models: [a.name, 'Opus 5.5'] } : {}) });
  }
  check(new Set(rows.map(r => JSON.stringify([r.model, r.setting, r.harness]))).size === rows.length, 'duplicate identity');
  check(mixed.rows.length === 8, 'substitution count');
  const tables: MeasureTables = { [benchmark]: [refs, cells, detail, mixed, partWeights] };
  return { rows: rows.sort((a, b) => b.score - a.score), tables };
}
