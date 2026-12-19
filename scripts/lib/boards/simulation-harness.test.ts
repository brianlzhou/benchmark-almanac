import assert from 'node:assert/strict';
import test from 'node:test';
import { launchers } from './robosimready.ts';
import { simulationHarness } from './simulation-harness.ts';

test('simulation results retain the published launcher even for private-only runs', () => {
  const byAgent = Object.fromEntries(Object.entries(launchers).map(([agent, launcher]) =>
    [agent, simulationHarness('robosimready', launcher)]));
  assert.deepEqual(byAgent, {
    'claude-opus-5-5': 'claude-code', 'gpt-6.1-sol': 'codex', 'gpt-6-astra': 'codex',
    'deepseek-v4.1-flash': 'codebuddy', 'glm-5.3-flash': 'codebuddy', 'kimi-k3.1-pro': 'codebuddy', 'hunyuan-4': 'codebuddy',
  });
  assert.deepEqual(['Claude Code', 'Codex', 'Antigravity'].map(s => simulationHarness('roboescape-fudan', s)),
    ['claude-code', 'codex', 'antigravity']);
});

test('simulation launcher labels are specific to the reviewed source', () => {
  for (const label of [undefined, '', 'Codex', 'Antigravity', 'Claude', 'Codex CLI v2']) {
    assert.throws(() => simulationHarness('robosimready', label), /Review robosimready harness/);
  }
  for (const label of [undefined, '', 'Codex CLI', 'CodeBuddy', 'Codex · API', 'claude-code']) {
    assert.throws(() => simulationHarness('roboescape-fudan', label), /Review roboescape-fudan harness/);
  }
});
