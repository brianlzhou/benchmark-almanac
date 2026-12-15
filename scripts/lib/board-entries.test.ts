import assert from 'node:assert/strict';
import test from 'node:test';
import {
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
