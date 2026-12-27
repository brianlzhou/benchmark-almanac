import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPath, readJson } from '../util.ts';
import type { MeasureTables } from '../../../src/lib/measure-tables.ts';

const data = readJson<MeasureTables>(dataPath('measure-tables.json'));
const rows = (id: string, key: string) => data[id].find(t => t.key === key)!.rows;

test('AgentChaosBench leaves unavailable raw traces blank and reports localization separately', () => {
  const diagnosis = rows('agentchaosbench', 'fault-type');
  assert.equal(diagnosis.length, 5);
  assert.equal(diagnosis.flatMap(r => r.values).filter(v => v === null).length, 6);
  assert.deepEqual(diagnosis.find(r => r.model === 'qwen3-5-9b')!.values, [19.2, 28, 15.2, 22.5]);
  assert.deepEqual(rows('agentchaosbench', 'location').find(r => r.model === 'deepseek-v4-pro')!.values, [31, 45, 22]);
});

test('DBA-Bench keeps two agent systems and the human reference distinct from the ReAct models', () => {
  const systems = rows('dba-bench', 'safe-pass');
  assert.equal(systems.filter(r => r.setting === 'ReAct' && r.model).length, 6);
  assert.equal(systems.filter(r => r.setting === 'GPT-5.5 backbone' && !r.model).length, 2);
  assert.deepEqual(systems.find(r => r.label === 'Human DBA')!.values, [94.7, 90, 95.5, 90]);
  assert.deepEqual(systems.find(r => r.label === 'Qwen3-Coder-Next')!.values, [3.5, 0, 4.5, 1.2]);
});

test('GeriMedBench uses the interactive study and keeps the reasoning score separate from percentages', () => {
  const study = data.gerimedbench.find(t => t.key === 'interactive')!;
  assert.equal(study.rows.length, 8);
  assert.deepEqual(study.rows.find(r => r.label === 'ATLAS')!.values, [44.17, 23.68, 85.53, 0, 64.09]);
  assert.deepEqual(study.columns.map(c => c.unit), ['%', '%', '%', '%', 'score']);
});

test('the two refusal modes and the six ToolHazard conditions stay separate', () => {
  const paired = rows('hoprefusalbench', 'search');
  assert.equal(paired.length, 10);
  assert.deepEqual(paired.find(r => r.model === 'gpt-5-4')!.values, [28.5, 68.8, 25.2, 72.7, 0.1, 36.4, 9.9]);
  const settings = rows('toolhazard-bench', 'outcomes');
  assert.equal(settings.length, 42);
  assert.equal(new Set(settings.map(r => r.setting)).size, 6);
  assert.equal(new Set(settings.map(r => r.label)).size, 7);
});

test('the two PaperGym tests use distinct columns and keep trained variants off the base models', () => {
  for (const [part, base, trained] of [['innov', 18.69, 24.47], ['design', 17.03, 21.88]] as const) {
    const study = rows('papergym-' + part, part);
    assert.equal(study.length, 24);
    assert.equal(study.filter(r => r.setting && !r.model).length, 12);
    assert.deepEqual(study.find(r => r.model === 'qwen3-8b')!.values, [base]);
    assert.deepEqual(study.find(r => r.label === 'Qwen3-8B' && r.setting === 'PaperGym-20k, OPSD + GRPO')!.values, [trained]);
  }
});
