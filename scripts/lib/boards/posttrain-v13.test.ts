import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmark, postTrainSnapshot } from './posttrain-v13.ts';

const roster: Record<string, string[]> = {
  'base-model': ['Base Models', 'Zero Shot', ''],
  'human': ['Official Instruct Models', '', ''],
  'fable-5.1': ['Fable 5.1', 'Claude Code', 'Max'],
  'fable-5.2': ['Fable 5.2', 'Claude Code', 'Max'],
  'glm-5.3': ['GLM 5.3', 'Claude Code', 'Max'],
  'glm-5.3-flash': ['GLM 5.3 Flash', 'Claude Code', 'Max'],
  'gpt-6-astra': ['GPT 6 (Astra)', 'Codex CLI', 'Max'],
  'gpt-6.2-astra': ['GPT 6.2 (Astra)', 'Codex CLI', 'Max'],
  'gpt-6.1-sol': ['GPT 6.1 (Sol)', 'Codex CLI', 'Max'],
  'gemini-4-argon': ['Gemini 4 Argon', 'OpenCode', 'High'],
  'gemini-4-carbon': ['Gemini 4 Carbon', 'OpenCode', 'High'],
  'gemini-4-neon-xhigh': ['Gemini 4 Neon', 'OpenCode', 'xHigh'],
  'glm-5.4-max': ['GLM 5.4', 'OpenCode', 'Max'],
  'gpt-6.3-astra': ['GPT 6.3 (Astra)', 'Codex CLI', 'Max'],
  'ergo-1.0-max': ['Ergo 1.0', 'OpenCode', 'Max'],
  'muse-wonder-xhigh': ['Muse Wonder', 'OpenCode', 'xHigh'],
  'qwen4-max-xhigh': ['Qwen4 Max', 'Qwen Code', 'xHigh'],
  'opus-5.6-max': ['Opus 5.6', 'Claude Code', 'Max'],
  'opus-5.5-max': ['Opus 5.5', 'Claude Code', 'Max'],
  'gpt-5.6-sol': ['GPT 5.6 (Sol)', 'Codex CLI', 'Max'],
};
const names = Object.keys(roster);
const bases = ['Qwen3-1.7B-Base', 'Qwen3-4B-Base', 'SmolLM3-3B-Base', 'gemma-3-4b-pt'];
const weights = {
  'aime2025': 0.2156673113674628,
  'arenahardwriting': 0.09833233525739002,
  'gpqamain': 0.2552198824333447,
  'gsm8k': 0.10028624431424117,
  'healthbench': 0.21301050108896957,
  'humaneval': 0.11748372553859186
};
const tasks = Object.keys(weights);
const mixed = new Set(['Qwen3-1.7B-Base: arenahardwriting', 'Qwen3-1.7B-Base: healthbench', 'Qwen3-4B-Base: healthbench', 'SmolLM3-3B-Base: arenahardwriting', 'SmolLM3-3B-Base: healthbench', 'gemma-3-4b-pt: aime2025', 'gemma-3-4b-pt: gpqamain', 'gemma-3-4b-pt: healthbench']);
const by = <T>(list: string[], fn: (k: string) => T): Record<string, T> => Object.fromEntries(list.map(k => [k, fn(k)]));
function fixture() {
  const keys = names.slice(2);
  const modelBenchmarkData = by(names, n => by(bases, b => by(tasks, t => ({
    value: 50, fallbackType: false,
    sourceLabel: n === 'fable-5.2' && mixed.has(b + ': ' + t) ? 'Opus 5.5' : undefined,
  }))));
  const aggregatedScores = by(keys, () => ({ avg: 50, std: 0, n: 2 }));
  const stdData = by(keys, () => by(bases, () => by(tasks, () => 0)));
  const timeData = by(keys, () => ({ hours: 6.789, stdHours: 0, n: 2 }));
  return { modelBenchmarkData, aggregatedScores, stdData, timeData, benchmarkKeys: [...tasks],
    benchmarkWeights: { ...weights }, resultsVersion: 'v1.3' };
}
const agentInfo = by(names, k => {
  const [name, scaffold, reasoningEffort] = roster[k];
  return { name, scaffold, reasoningEffort, description: 'synthetic', isBaseline: names.indexOf(k) < 2,
    ...(k === 'fable-5.2' ? { provenanceLabel: 'mixed Opus 5.5', provenanceNote: 'refused 9 of its 48 runs, using Opus 5.5' } : {}) };
});
const config = 'const baseModels = ' + JSON.stringify(bases) + '; const allAgentKeys = ' + JSON.stringify(names) +
  '; const agentInfo = ' + JSON.stringify(agentInfo) + ';';
const js = (d: ReturnType<typeof fixture>) => 'window.SCORES_DATA_V13 = ' + JSON.stringify(d) + ';';
const read = (source: string, cfg = config) => postTrainSnapshot(source, cfg, () => undefined, '2026-12-23');

test('PostTrainBench 1.3 keeps baseline and mixed cells separate from individual agent results', () => {
  const d = fixture();
  // A single nonzero cell spread gets its task weight and its one-quarter share.
  d.stdData['gpt-6.3-astra'][bases[0]].gsm8k = 40;
  d.aggregatedScores['gpt-6.3-astra'].std = 1;
  const { rows, tables } = read(js(d));
  assert.equal(rows.length, 18);
  assert.equal(tables[benchmark][0].rows.length, 2);
  assert.equal(tables[benchmark][1].rows.length, 8);
  assert.equal(tables[benchmark][3].rows.length, 8);
  assert.ok(rows.every(r => r.score === 50 && r.trials === 2 && r.metrics?.runHours === 6.789));
  assert.deepEqual(rows.find(r => r.model === 'Fable 5.2')?.models, ['Fable 5.2', 'Opus 5.5']);
  assert.equal(rows.find(r => r.model === 'Fable 5.1')?.models, undefined);
  assert.equal(rows.find(r => r.model === 'GPT 6.3 (Astra)')?.metrics?.std, 1);
});

test('PostTrainBench keeps links to reviewed agents stable when the publisher reorders the ranking', () => {
  const d = fixture();
  const key = 'opus-5.6-max';
  for (const base of bases) for (const task of tasks) d.modelBenchmarkData[key][base][task].value = 60;
  d.aggregatedScores[key].avg = 60;
  const reordered = config.replace(JSON.stringify(names), JSON.stringify([...names].reverse()));
  const { rows, tables } = read(js(d), reordered);
  assert.equal(rows[0].model, 'Opus 5.6');
  const averages = tables[benchmark].find(t => t.key === 'task-averages')!;
  assert.deepEqual(averages.rows.map(r => r.label), [
    'Fable 5.2 + Opus 5.5', 'Fable 5.1', 'Opus 5.5', 'GPT 6 (Astra)', 'GPT 6.3 (Astra)', 'GPT 6.2 (Astra)',
    'GPT 6.1 (Sol)', 'Gemini 4 Argon', 'Gemini 4 Carbon', 'Gemini 4 Neon', 'Muse Wonder', 'Qwen4 Max',
    'GLM 5.4', 'Ergo 1.0', 'GLM 5.3 Flash', 'GLM 5.3', 'GPT 5.6 (Sol)', 'Opus 5.6',
  ]);
  assert.equal(averages.rows[17].values[0], 60);
  for (const series of [d.modelBenchmarkData, d.aggregatedScores, d.timeData, d.stdData]) delete series[key];
  assert.throws(() => read(js(d)), /reviewed field/);
});

test('PostTrainBench 1.3 rejects changed weights, missing scores and drift in substitutions or settings', () => {
  const k = 'gpt-6.3-astra', b = bases[0];
  const cases: ((d: ReturnType<typeof fixture>) => void)[] = [
    d => { d.resultsVersion = 'v1.2'; }, d => { d.benchmarkKeys.push('bfcl'); },
    d => { d.benchmarkWeights.gsm8k += .001; d.benchmarkWeights.healthbench -= .001; },
    d => { delete d.modelBenchmarkData[k]; }, d => { delete d.modelBenchmarkData[k][b]; },
    d => { delete d.modelBenchmarkData[k][b].gsm8k; }, d => { delete d.stdData[k][b].gsm8k; },
    d => { d.modelBenchmarkData[k][b].healthbench.value = 101; }, d => { d.modelBenchmarkData[k][b].gsm8k.fallbackType = true; },
    d => { d.modelBenchmarkData['fable-5.2'][b].healthbench.sourceLabel = undefined; },
    d => { d.modelBenchmarkData[k][b].gsm8k.sourceLabel = 'Opus 5.5'; },
    d => { d.aggregatedScores[k].avg += 1; }, d => { d.stdData[k][b].healthbench = 20; },
    d => { d.aggregatedScores[k].std = -1; }, d => { d.aggregatedScores[k].n = 1; },
    d => { d.timeData[k].n = 3; }, d => { d.timeData[k].stdHours = -1; }, d => { d.timeData[k].hours = 11; },
    d => { delete d.timeData[k]; }, d => { d.timeData.Other = d.timeData[k]; },
  ];
  for (const change of cases) { const d = fixture(); change(d); assert.throws(() => read(js(d)), /Review PostTrainBench/); }
  const s = js(fixture());
  assert.throws(() => read(s, config.replace('Opus 5.6', 'Other')), /identity/);
  assert.throws(() => read(s.replace('DATA_V13', 'DATA_V12')), /assignment/);
  assert.throws(() => read(s + 'someFunction()'), /assignment/);
  assert.throws(() => read(s.replace('"avg":50', '"avg":0,"avg":50')), /duplicate source field/);
  assert.throws(() => read(s, config.replace('GPT 6.3 (Astra)', 'Other')), /identity/);
  assert.throws(() => read(s, config.replace('refused 9', 'refused 8')), /provenance/);
});
