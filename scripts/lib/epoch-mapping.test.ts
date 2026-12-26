import test from 'node:test';
import assert from 'node:assert/strict';
import { arcRunSetting, epochNamedClaim, epochReleaseDate, epochModelOverride, epochSetting, epochScoreColumn, epochSecondaryMetrics, epochBenchmarkOverride, epochRecord, futureSearchScore, retainsFutureSearch } from './epoch-mapping.ts';

test('Mistral 7B Instruct v0.3 and the shared API name do not become the base weights', () => {
  const instruct = { id: 'mistral-7b-instruct-v0-3', released: '2024-05-22' };
  for (const benchmark of ['GPQA diamond', 'MATH level 5', 'MMLU', 'DTBench']) {
    assert.deepEqual(epochModelOverride(benchmark, 'Mistral-7B-Instruct-v0.3'), { id: instruct.id });
    assert.deepEqual(epochModelOverride(benchmark, 'open-mistral-7b'), { unmatched: 'open-mistral-7b' });
    for (const version of ['Mistral-7B-v0.3', 'Mistral-7B-Instruct-v0.3-ft', 'open-mistral-7b-2405'])
      assert.equal(epochModelOverride(benchmark, version), undefined);
  }
  assert.equal(epochReleaseDate(instruct, '2024-05-27'), '2024-05-22');
  for (const date of [null, '2023-09-27', '2024-05-22', '2025-01-02'])
    assert.equal(epochReleaseDate(instruct, date), date);
  for (const model of [undefined, { ...instruct, id: 'mistral-7b-v0-3' }, { ...instruct, released: '2024-05-21' }])
    assert.equal(epochReleaseDate(model, '2024-05-27'), '2024-05-27');
});

test('Inkling-Small uses its own July release without moving other dates', () => {
  const small = { id: 'inkling-small', released: '2026-07-30' };
  assert.equal(epochReleaseDate(small, '2026-07-15'), '2026-07-30');
  for (const date of [null, '2026-07-30', '2026-10-16']) assert.equal(epochReleaseDate(small, date), date);
  for (const model of [undefined, { id: 'inkling' }, { id: 'inkling-2-small' }, { ...small, released: '2026-08-01' }])
    assert.equal(epochReleaseDate(model, '2026-07-15'), '2026-07-15');
});

test('December 2025 Ministral stays distinct from the October 2024 model', () => {
  for (const board of ['LMCA', 'DTBench']) {
    assert.deepEqual(epochModelOverride(board, 'ministral-3b-2512'), { unmatched: 'ministral-3b-2512' });
    assert.equal(epochModelOverride(board, 'ministral-3b-2410'), undefined);
    assert.equal(epochModelOverride(board, 'ministral-8b-2512'), undefined);
  }
  assert.equal(epochModelOverride('Other board', 'ministral-3b-2512'), undefined);
});

test('ARC retains both the reported budget and effort when the version agrees', () => {
  const flash = 'gemini-3-flash-preview';
  const name = 'Gemini 3 Flash (Preview, High)';
  for (const board of ['ARC-AGI', 'ARC-AGI-2']) {
    assert.equal(arcRunSetting(board, flash, name, null), 'high');
    assert.equal(arcRunSetting(board, flash, name, 'low'), 'low');
    assert.equal(arcRunSetting(board, flash, 'Gemini 3 Flash', null), null);
    for (const effort of ['Low', 'Medium', 'High', 'Max']) {
      const setting = effort.toLowerCase();
      const version = 'claude-opus-4-6_' + setting;
      const label = 'Claude Opus 4.6 (120K, ' + effort + ')';
      assert.equal(arcRunSetting(board, version, label, setting), '120k thinking, ' + setting);
      assert.equal(arcRunSetting(board, version, label.replace('120K', '64K'), setting), setting);
      assert.equal(arcRunSetting(board, version, label, 'unknown'), 'unknown');
      assert.equal(arcRunSetting(board, 'claude-opus-4-6', label, setting), setting);
      assert.equal(arcRunSetting('Other board', version, label, setting), setting);
    }
  }
  assert.equal(arcRunSetting('Other board', flash, name, null), null);
});

test('Aider experimental Gemini stays unmatched without changing other sources', () => {
  assert.deepEqual(epochModelOverride('Aider polyglot', 'gemini-exp-1206'), { unmatched: 'gemini-exp-1206' });
  assert.equal(epochModelOverride('Aider polyglot', 'gemini-2.0-flash-exp'), undefined);
  assert.equal(epochModelOverride('Other board', 'gemini-exp-1206'), undefined);
});

test('WeirdML Chat uses the exact Chat model without changing GPT-5 efforts', () => {
  assert.deepEqual(epochModelOverride('WeirdML', 'gpt-5-chat'), { id: 'gpt-5-chat' });
  assert.equal(epochModelOverride('WeirdML', 'gpt-5_high'), undefined);
  assert.equal(epochModelOverride('Other board', 'gpt-5-chat'), undefined);
});

test('WeirdML v3 selects Score while v2 and other benchmark columns stay unchanged', () => {
  assert.equal(epochScoreColumn('WeirdML v3', 'Max performance'), 'Score');
  assert.equal(epochScoreColumn('WeirdML', 'Accuracy'), 'Accuracy');
  assert.equal(epochScoreColumn('Other board', 'Max performance'), 'Max performance');
  assert.equal(epochScoreColumn('METR Time Horizons', 'Wrong column'), 'Time horizon');
  assert.equal(epochScoreColumn('APEX-Agents', 'Pass@1 score'), 'Mean score');
});

test('APEX-Agents keeps Pass@1 as a percentage beside the mean score', () => {
  assert.deepEqual(epochSecondaryMetrics('APEX-Agents', { 'Pass@1 score': '0.8420000000000001' }), { passAt1: 84.2 });
  assert.equal(epochSecondaryMetrics('APEX-Agents', { 'Pass@1 score': '' }), null);
  assert.throws(() => epochSecondaryMetrics('APEX-Agents', { 'Pass@1 score': '84.2' }));
});

test('WeirdML v3 preserves final performance as a percentage and rejects invalid units', () => {
  assert.deepEqual(epochSecondaryMetrics('WeirdML v3', { 'Max performance': '0.4352721909090909' }), { finalPerformance: 43.52721909090909 });
  assert.deepEqual(epochSecondaryMetrics('WeirdML v3', { 'Max performance': '0' }), { finalPerformance: 0 });
  assert.equal(epochSecondaryMetrics('WeirdML v3', { 'Max performance': ' ' }), null);
  assert.equal(epochSecondaryMetrics('Other board', { 'Max performance': '1' }), null);
  assert.throws(() => epochSecondaryMetrics('WeirdML v3', { 'Max performance': '43.5' }));
});

test('ProofBench remaps only explicitly identified v1.1 regrades', () => {
  const notes = (Notes: string) => ({ Notes });
  assert.equal(epochBenchmarkOverride('ProofBench', notes('ProofBench v1.1 re-grade: corrected formalizations. Not comparable to v1.0-era values.')), 'proofbench-1-1');
  assert.equal(epochBenchmarkOverride('ProofBench', notes('ProofBench v1.1 regrade')), 'proofbench-1-1');
  assert.equal(epochBenchmarkOverride('ProofBench', notes('ProofBench v1.0 original')), undefined);
  assert.equal(epochBenchmarkOverride('ProofBench', notes('Plans mention v1.1')), undefined);
  assert.equal(epochBenchmarkOverride('Other board', notes('ProofBench v1.1 re-grade')), undefined);
});

test('METR rows follow Epoch\'s METR version column, and only v1.1 moves', () => {
  assert.equal(epochBenchmarkOverride('METR Time Horizons', { 'METR version': 'METR-Horizon-v1.1' }), 'metr-time-horizon-1-1');
  assert.equal(epochBenchmarkOverride('METR Time Horizons', { 'METR version': 'METR-Horizon-v1.0' }), undefined);
  assert.equal(epochBenchmarkOverride('METR Time Horizons', { 'METR version': '' }), undefined);
  assert.equal(epochBenchmarkOverride('Other board', { 'METR version': 'METR-Horizon-v1.1' }), undefined);
});

test('OSWorld 2.0 rows for models from July 2026 go to the August patch release', () => {
  assert.equal(epochBenchmarkOverride('OSWorld 2.0', { 'Release date': '2026-07-24' }), 'osworld-2-0-2026-08-08');
  assert.equal(epochBenchmarkOverride('OSWorld 2.0', { 'Release date': '2026-05-28' }), undefined);
  assert.equal(epochBenchmarkOverride('OSWorld 2.0', {}), undefined);
});

test('FutureSearch fractions require evidence from the current or historical board', () => {
  assert.equal(epochRecord('DeepResearch Bench'), 'deep-research-bench-futuresearch');
  assert.equal(epochRecord('DeepResearch-Bench'), undefined);
  const row = { 'Average score': '0.5529999999999999', Source: 'https://evals.futuresearch.ai/#drb', 'Source link': '' };
  assert.equal(futureSearchScore(row), 0.553);
  const old = { 'Average score': '0.436', Source: 'DeepResearchBench Leaderboard', 'Source link': 'https://drb.futuresearch.ai' };
  assert.equal(futureSearchScore(old), 0.436);
  for (const link of ['', 'https://deepresearch-bench.github.io/', 'https://drb.futuresearch.ai.example.org'])
    assert.equal(futureSearchScore({ ...old, 'Source link': link }), undefined);
  assert.equal(futureSearchScore({ ...row, Source: 'https://evals.futuresearch.ai/#btf3' }), undefined);
  for (const bad of ['', ' ', 'NaN', '43.6', '1.001', '-0.1'])
    assert.equal(futureSearchScore({ ...old, 'Average score': bad }), undefined);
  for (const endpoint of ['0', '1'])
    assert.equal(futureSearchScore({ ...old, 'Average score': endpoint }), Number(endpoint));
});

test('FutureSearch copies retain repeated identities, dates and multiplicity', () => {
  const a = ['gemini-2-5-pro-jun-2025', null, 0.428, '2025-06-05'];
  const b = ['gemini-2-5-pro-jun-2025', null, 0.415, '2025-06-17'];
  assert.ok(retainsFutureSearch([a, b], [b, a]));
  assert.ok(!retainsFutureSearch([a, b], [a, a]));
  assert.ok(!retainsFutureSearch([a, a], [a, b]));
  assert.ok(!retainsFutureSearch([b], [[...b.slice(0, 3), a[3]]]));
});

test('whole Epoch files pinned to the version they hold', () => {
  assert.equal(epochRecord('MazeBench'), 'maze-bench');
  assert.equal(epochRecord('FrontierCode'), 'frontiercode-1-1');
  assert.equal(epochRecord('CursorBench'), 'cursorbench-4-1');
  assert.equal(epochRecord('PostTrainBench'), 'posttrainbench-1-2');
  assert.equal(epochRecord('APEX-Agents'), 'apex-agents-1-1');
  assert.equal(epochRecord('GPQA diamond'), undefined);
});

test('self-hosted Gemma keeps both hosting and effort across display name changes', () => {
  const id = 'gemma-4-31B-it-self-hosted';
  assert.equal(epochSetting(id, 'thinking'), 'self-hosted, thinking');
  assert.equal(epochSetting(id, 'self-hosted, thinking'), 'self-hosted, thinking');
  assert.equal(epochSetting(id + '_none', 'no thinking'), 'self-hosted, no thinking');
  assert.equal(epochSetting(id + '_unknown', 'unknown'), 'self-hosted, unknown');
  assert.equal(epochSetting(id, null), 'self-hosted');
  assert.equal(epochSetting('gemma-4-31B-it-qat-w4a16-ct', 'thinking'), 'thinking');
  assert.equal(epochSetting('gemma-4-31b-it', null), null);
});

test('MazeBench keeps published costs within the stated budget', () => {
  assert.deepEqual(epochSecondaryMetrics('MazeBench', { Cost: '1790.06' }), { costUSD: 1790.06 });
  assert.deepEqual(epochSecondaryMetrics('MazeBench', { Cost: '0' }), { costUSD: 0 });
  assert.equal(epochSecondaryMetrics('MazeBench', {}), null);
  for (const Cost of ['2000.01', '-1', 'unavailable']) assert.throws(() => epochSecondaryMetrics('MazeBench', { Cost }));
  assert.equal(epochSecondaryMetrics('Other board', { Cost: '12' }), null);
});

test('only reviewed blank-version claims keep their exact identifiers and stated shot counts', () => {
  const phi = { Source: 'Textbooks Are All You Need II: phi-1.5 technical report', 'Source link': 'http://arxiv.org/abs/2309.05463',
    Name: 'GPT-Neo-2.7B', 'Model version': '' };
  const arc = { ...phi, id: 'recl5dU2L0etusoaO', Shots: '', 'Challenge score': '0.274' };
  const win = { ...phi, id: 'rec1UadYIFb39uga7', Shots: '0', Accuracy: '0.577' };
  const mmlu = { Source: 'LLaMA: Open and Efficient Foundation Language Models', 'Source link': 'http://arxiv.org/abs/2302.13971',
    Name: 'GPT-NeoX 20B', 'Model version': '', Shots: '5', EM: '0.336', id: 'recSr00Py8AW3SFO3' };
  const match = (r: Record<string, string>, peers = [r]) =>
    epochNamedClaim('ARC AI2', 'arc_ai2_external.csv', 'Challenge score', r, peers);
  assert.equal(match(arc)?.version, 'gpt-neo-2.7B');
  assert.equal(match(arc)?.setting, '0-shot');
  assert.equal(match(arc)?.harness, 'lm-evaluation-harness');
  assert.equal(epochNamedClaim('MMLU', 'mmlu_external.csv', 'EM', mmlu, [mmlu])?.harness, null);
  assert.equal(epochNamedClaim('Winogrande', 'wino_grande_external.csv', 'Accuracy', win, [win])?.setting, '0-shot');
  assert.equal(epochNamedClaim('MMLU', 'mmlu_external.csv', 'EM', mmlu, [mmlu])?.model, 'gpt-neox-20b');
  assert.equal(epochNamedClaim('MMLU', 'mmlu_external.csv', 'EM', mmlu, [mmlu])?.setting, '5-shot');
  const changes: Record<string, string>[] = [{ Source: 'other' }, { id: 'other' }, { 'Source link': '' }, { 'Model version': 'unknown' },
    { Name: 'GPT-Neo-1.3B' }, { Shots: '5' }, { Notes: 'blend' }, { Agent: 'other' }, { 'Challenge score': ' ' },
    { 'Challenge score': '0.271' }, { 'Challenge score': '27.4' }, { 'Challenge score': 'NaN' }];
  for (const change of changes) {
    assert.equal(match({ ...arc, ...change }), undefined);
  }
  assert.equal(match(arc, [arc, { ...arc }]), undefined);
  assert.equal(match(arc, [arc, { ...arc, id: 'new', 'Model version': 'gpt-neo-2.7B' }]), undefined);
  assert.equal(epochNamedClaim('ARC-AGI', 'arc_ai2_external.csv', 'Challenge score', arc, [arc]), undefined);
  assert.equal(epochNamedClaim('ARC AI2', 'arc_ai2_external.csv', 'Easy score', arc, [arc]), undefined);
  assert.equal(epochNamedClaim('ARC AI2', 'other.csv', 'Challenge score', arc, [arc]), undefined);
});
