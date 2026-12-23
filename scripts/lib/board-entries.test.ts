import assert from 'node:assert/strict';
import test from 'node:test';
import type { Score } from '../../src/lib/types.ts';
import { boardCost } from '../../src/lib/format.ts';
import {
  blendEffort,
  boardCostLabel,
  settingRuns,
  dedicatedHarnessSystem,
  entryDedupKey,
  formatEntryLabel,
  isNamedAggregate,
} from '../../src/lib/board-entries.ts';

const FH = { id: 'frontierharness-eval-v1-1', harnessScope: 'agent-harness' as const };
const HARBOR = { id: 'harbor-index' };
const REG = { id: 'swe-bench-verified' };
const FIVE = ['glm-5-3', 'glm-5-3-flash', 'deepseek-v4-1-flash-1017', 'muse-spark-open', 'kimi-k3'];
const NAMES: Record<string, string> = {
  'glm-5-3': 'GLM-5.3',
  'glm-5-3-flash': 'GLM-5.3 Flash',
  'deepseek-v4-1-flash-1017': 'DeepSeek V4.1 Flash',
  'muse-spark-open': 'Muse Spark Open',
  'kimi-k3': 'Kimi K3',
};
const nameOf = (id: string) => (id.startsWith('~') ? id.slice(1) : (NAMES[id] ?? id));

test('dedicatedHarnessSystem preserves distinct harness labels on dedicated boards without duplicating own names', () => {
  assert.equal(dedicatedHarnessSystem(FH, 'mini-SWE-agent', ['GLM-5.3', 'glm-5-3']), 'mini-SWE-agent');
  assert.equal(dedicatedHarnessSystem(FH, 'ZCode', ['GLM-5.3', 'glm-5-3']), 'ZCode');
  assert.equal(dedicatedHarnessSystem(FH, 'DSH Minimal', ['DeepSeek V4.1 Flash']), 'DSH Minimal');
  assert.equal(dedicatedHarnessSystem(FH, 'ZCode', ['Five-model average']), 'ZCode');
  // Catalog-listed dedicated harness boards (without explicit harnessScope) are covered too
  assert.equal(dedicatedHarnessSystem(HARBOR, 'Terminus 2', ['Gemini 3.1 Pro']), 'Terminus 2');
  // Repeats of own name or blank/unknown harnesses stay undefined
  assert.equal(dedicatedHarnessSystem(FH, 'Claude Code', ['Claude Code']), undefined);
  assert.equal(dedicatedHarnessSystem(FH, 'unknown', ['GLM-5.3']), undefined);
  assert.equal(dedicatedHarnessSystem(FH, '   ', ['GLM-5.3']), undefined);
  // Regular (non-dedicated) boards remain untouched
  assert.equal(dedicatedHarnessSystem(REG, 'Claude Code', ['Claude Opus 4.6']), undefined);
});

test('a system board can keep the agent and both effort labels on an unlisted blend', () => {
  const name = 'GPT5.2 (Medium) + Flash3 (Minimal)';
  const system = dedicatedHarnessSystem(REG, 'Brokk', [name], true);
  const info = { models: ['~GPT5.2 (Medium)', '~Flash3 (Minimal)'] };
  assert.equal(formatEntryLabel({ model: '', name, system, info }, nameOf), 'Brokk (' + name + ')');
  assert.equal(dedicatedHarnessSystem(REG, 'Brokk', ['Brokk'], true), undefined);
  assert.equal(dedicatedHarnessSystem(REG, 'Brokk', [name]), undefined);
});

test('entryDedupKey keeps lab, reference, and pooled aggregate rows distinct on dedicated harness boards', () => {
  // Single-model lab vs reference harness stay distinct on Every entry
  const zcode = entryDedupKey({ model: 'glm-5-3', harness: 'ZCode', system: 'ZCode' }, FH);
  const mini = entryDedupKey({ model: 'glm-5-3', harness: 'mini-SWE-agent', system: 'mini-SWE-agent' }, FH);
  assert.notEqual(zcode, mini);

  // Even without system populated, dedicated harness boards key on harness for both tracked and unlisted rows
  const dshMin = entryDedupKey({ model: 'deepseek-v4-1-flash-1017', harness: 'DSH Minimal' }, FH);
  const dshCode = entryDedupKey({ model: 'deepseek-v4-1-flash-1017', harness: 'DSH Code' }, FH);
  assert.notEqual(dshMin, dshCode);

  const aggZ = entryDedupKey({ model: '', name: 'Five-model average', harness: 'ZCode', info: { models: FIVE } }, FH);
  const aggC = entryDedupKey({ model: '', name: 'Five-model average', harness: 'Codex CLI', info: { models: FIVE } }, FH);
  assert.notEqual(aggZ, aggC);

  // Per-model mode (Models / Standard harness tabs) collapses strictly to model id
  assert.equal(entryDedupKey({ model: 'glm-5-3', harness: 'ZCode', system: 'ZCode' }, FH, { byModel: true }), 'glm-5-3');
  assert.equal(entryDedupKey({ model: 'glm-5-3', harness: 'mini-SWE-agent', system: 'mini-SWE-agent' }, FH, { byModel: true }), 'glm-5-3');

  // Regular boards keep legacy key semantics when system is unset
  const regA = entryDedupKey({ model: '', name: 'Qwen-2.5-Math 7B', harness: 'Verifier A', info: { models: ['~a', '~b'] } }, REG);
  const regB = entryDedupKey({ model: '', name: 'Qwen-2.5-Math 7B', harness: 'Verifier B', info: { models: ['~a', '~b'] } }, REG);
  assert.equal(regA, regB);
  assert.equal(regA, '~Qwen-2.5-Math 7B');
});

test('formatEntryLabel and isNamedAggregate label pooled aggregates with their harness', () => {
  const agg = { model: '', name: 'Five-model average', system: 'ZCode', info: { models: FIVE } };
  assert.equal(isNamedAggregate({ model: '', name: 'Five-model average', system: 'ZCode', models: FIVE }), true);
  assert.equal(formatEntryLabel(agg, nameOf), 'ZCode (Five-model average)');

  // Small blends (2-3 models) keep the joined model names
  const pair = { model: '', name: 'Blend', system: 'LemonHarness', info: { models: ['glm-5-3', 'kimi-k3'] } };
  assert.equal(isNamedAggregate({ model: '', name: 'Blend', system: 'LemonHarness', models: ['glm-5-3', 'kimi-k3'] }), false);
  assert.equal(formatEntryLabel(pair, nameOf), 'LemonHarness (GLM-5.3 + Kimi K3)');

  // Single-model dedicated-harness entry reads as "Harness + Model"
  assert.equal(formatEntryLabel({ model: 'kimi-k3', system: 'Kimi Code' }, nameOf), 'Kimi Code + Kimi K3');
  // Unlisted aggregate without system falls back to joined models
  assert.equal(formatEntryLabel({ model: '', name: 'Five-model average', info: { models: FIVE.slice(0, 2) } }, nameOf), 'GLM-5.3 + GLM-5.3 Flash');
});

const options = { byModel: false, effort: false, chartScores: [] as Score[] };
const run = (setting: string | null, value: number, fields: Partial<Score> = {}): Score =>
  ({ benchmark: REG.id, source: 'leaderboard', unit: '%', model: 'm', setting, value, ...fields });

test('show only whole-benchmark scores when distinct settings would be hidden', () => {
  const a = run('Original', 86), b = run('Audited', 96), single = run('Original', 89, { model: 'other' });
  const rows = [a, b, single];
  for (const extra of [run('Original', 72), run('Audited', 75, { source: 'card' }), run('Audited', 83, { unit: 'rating' }),
    run('Audited', 99, { measure: 'detail' }), run('Audited', NaN), run('Audited', 72, { benchmark: 'another' })]) {
    assert.deepEqual(settingRuns([a, extra], REG, options), []);
  }
  assert.deepEqual(settingRuns([a], REG, options), []);
  assert.deepEqual(settingRuns([run(null, 6), run('unknown', 7)], REG, options), []);
  assert.deepEqual(settingRuns([single, a], REG, options), []);
  assert.deepEqual(settingRuns(rows, REG, options), [b, single, a]);
  assert.deepEqual(settingRuns(rows, { ...REG, better: 'lower' }, options), rows.toSorted((x, y) => x.value - y.value));
  assert.deepEqual(rows, [a, b, single]);
});

test('effort and score tables suppress duplicates, including mixed unlisted entries', () => {
  const a = run('low', 42), b = run('high', 44);
  const x = run('A', 60, { model: '', name: 'X' }), y = run('B', 70, { model: '', name: 'X' });
  const other = run('A', 50, { model: '', name: 'Other' });
  const tracked = [a, b];
  assert.deepEqual(settingRuns(tracked, REG, { ...options, effort: true }), []);
  assert.deepEqual(settingRuns(tracked, REG, { ...options, chartScores: tracked }), []);
  assert.deepEqual(settingRuns(tracked, REG, { ...options, chartScores: [a] }), [b, a]);
  assert.deepEqual(settingRuns([x, other], REG, options), []);
  assert.deepEqual(settingRuns([...tracked, x, other, y], REG, { ...options, effort: true }), [y, x]);
  assert.deepEqual(settingRuns([...tracked, x, y], REG, { ...options, effort: true, chartScores: [x, y] }), []);
  assert.deepEqual(settingRuns([...tracked, x, y], REG, { ...options, chartScores: tracked }), [y, x]);
});

test('a dedicated harness and a standalone product remain separate entries', () => {
  const a = run('A', 40, { benchmark: FH.id, harness: 'Alpha', system: 'Alpha' });
  const b = run('B', 42, { benchmark: FH.id, harness: 'Beta', system: 'Beta' });
  assert.deepEqual(settingRuns([a, b], FH, options), []);
  assert.deepEqual(settingRuns([a, b], FH, { ...options, byModel: true }), [b, a]);
  const product = run('A', 75, { product: 'chatgpt', system: 'ChatGPT' });
  assert.deepEqual(settingRuns([product, run('B', 74)], REG, options), []);
  const expanded = { ...product, setting: 'B', value: 88 };
  assert.deepEqual(settingRuns([product, expanded], REG, options), [expanded, product]);
});

test('large boards include every run from each repeated entry, without unrelated singletons', () => {
  const entries = Array.from({ length: 12 }, (_, i) => run('low', i, { model: 'model-' + i }));
  const higher = { ...entries[2], setting: 'high', value: 6 };
  assert.deepEqual(settingRuns([...entries, higher], REG, options), [higher, entries[2]]);
});

test('costs preserve cents and fractions of a cent and state what they buy', () => {
  assert.equal(boardCostLabel('customer-support-tickets-anthropic'), 'Cost per ticket');
  assert.equal(boardCostLabel('issue-triage-anthropic', 'run'), 'Cost per run');
  assert.equal(boardCostLabel('other'), 'Cost per task');
  assert.deepEqual([0.0343, 0.0293, 0.4, 1.4, 5.01, 0, 0.000013, 143.28].map(boardCost),
    ['$0.0343', '$0.0293', '$0.40', '$1.40', '$5.01', '$0.00', '$0.000013', '$143.28']);
  assert.deepEqual([null, undefined, NaN, -1, Infinity].map(boardCost), Array(5).fill(undefined));
});

test('blend effort retains the named participant setting when replacing a team label', () => {
  const pair = ['Muse Realtime Voice 1.0', 'Muse Ember 1.1'];
  assert.deepEqual(blendEffort('Muse Realtime Voice (Ember: max)', pair), { index: 1, effort: 'max' });
  assert.deepEqual(blendEffort('GPT-Live-1.2 (Astra: medium)', ['GPT-Live-1.2', 'GPT-6.3 Astra']), { index: 1, effort: 'medium' });
  assert.equal(blendEffort('Other (Astra: medium)', pair), undefined);
  assert.equal(blendEffort('Other (Member: max)', pair), undefined);
  assert.equal(blendEffort('Muse (Ember: score)', pair), undefined);
  assert.equal(blendEffort('Muse (Ember: max)', pair.slice(1)), undefined);
  assert.equal(blendEffort('Muse (Ember: max)', ['Ember 1.0', 'Ember 1.1']), undefined);
  assert.equal(blendEffort(undefined, pair), undefined);
});
