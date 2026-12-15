import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildHarnessIndex, resolveHarness } from '../../src/lib/harness-analytics.ts';
import type { Harness } from '../../src/lib/types.ts';
import { dataPath, readJson } from './util.ts';
import { appworldFineTune, appworldBoard } from './boards/appworld.ts';
import appworld from '../leaderboards/appworld.ts';
import androidworld from '../leaderboards/androidworld.ts';
import arena from '../leaderboards/android-agent-arena-100.ts';
import osworld from '../leaderboards/osworld-verified.ts';

test('MobileUse needs the source spelling and the exact board', () => {
  const index = buildHarnessIndex(readJson<Harness[]>(dataPath('harnesses.json')));
  const find = (raw: string, benchmark?: string) => resolveHarness(raw, index, { benchmark })?.id;
  assert.equal(find('MobileUse', 'androidworld'), 'madeagents-mobileuse');
  assert.equal(find('Mobile-Use', 'android-agent-arena-100'), 'madeagents-mobileuse');
  assert.equal(find(' mobile-use ', 'androidworld'), 'minitap-mobile-use');
  assert.equal(find('MobileUse-v2', 'androidworld'), 'madeagents-mobileuse');
  assert.equal(find('MobileUseAgent', 'androidworld'), undefined);
  assert.equal(find('MobileUse'), undefined);
  assert.equal(find('Mobile-Use', 'androidworld'), undefined);
  assert.equal(find('mobile-use', 'android-agent-arena-100'), undefined);
  assert.equal(find('mobile-use v1.2.3', 'androidworld'), undefined);
});

test('AppWorld distinguishes a trained submission from its base model and judge', () => {
  const name = 'Qwen3.5-27B';
  const variant = (description: string) => appworldFineTune({
    llm: { name, tooltip: name + ' ' + description }, method: { name: 'SynthAPI' },
  });
  for (const s of ['finetuned on 458,000 RL environments', 'fine-tuned with reference data', 'fine tuned on examples']) {
    assert.equal(variant(s), name + ' (SynthAPI finetuned)');
  }
  assert.equal(variant('not finetuned on this task'), undefined);
  assert.equal(variant('uses a finetuned judge'), undefined);
});

test('agent submissions stay separate across AppWorld splits and computer use boards', () => {
  const normal = appworldBoard('test-normal');
  const challenge = appworldBoard('test-challenge');
  for (const reader of [appworld, normal, challenge, androidworld, arena, osworld]) {
    assert.equal(reader.harnesses, 'system', reader.benchmark);
  }
  for (const reader of [normal, challenge]) {
    assert.equal(reader.aliases?.['deepseek-ai/deepseek-coder-33b-instruct'], 'deepseek-coder-33b');
    assert.equal(reader.aliases?.['meta-llama/Llama-3-70b-chat-hf'], 'llama-3-70b');
  }
});
