import { test } from 'node:test';
import assert from 'node:assert/strict';
import board, { toyChallengeRows } from '../leaderboards/toy-challenge.ts';
import { makeResolver } from './models.ts';

const models = ['GPT-6.2 Astra', 'GPT-6.2 Sol', 'Fable 5.2', 'GPT-6 Astra', 'GPT-6.1 Sol', 'Opus 5.5',
  'Qwen4-Max', 'Kimi K3.1 Pro', 'HY4', 'DeepSeek V4.1'];
const scores = models.flatMap((name, i) =>
  (i < 6 ? ['High', 'Medium', 'Low'] : [i === 6 ? 'Default' : 'High']).map(setting =>
    '| ' + name + ' | ' + setting + ' | ' + (name === 'GPT-6.2 Astra' && setting === 'High'
      ? '**80.4** | 100.0 | 85.2 | 76.5 | 60.5 | 126' : '0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 1,298') + ' |'));
const fixture = [
  '## Main Results',
  'We evaluate 10 frontier models across 22 reasoning configurations on all 107 tasks. ' +
    'Each configuration runs three independent repeats per task under a shared 40-round budget and a 64K-token per-round output ceiling. ' +
    'Scores report avg@3 (%) (averaged across 3 repeats per task, then equally across all 107 tasks); ' +
    'Tokens / Step reports median output tokens per interaction round.',
  '| Model | Effort | Overall | L1 | L2 | L3 | L4 | Tokens / Step |',
  '| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...scores, '## Benchmark Overview',
  '| Information Use | L1 · Perception | A | 26 |',
  '| Information Use | L2 · Control | B | 27 |',
  '| Information Acquisition | L3 · Exploration | C | 27 |',
  '| Information Acquisition | L4 · Induction | D | 27 |',
  '| **Total** | **All Four Levels** | Shared **40-round** interaction budget per trial | **107** |',
  '### Pure-Visual Interaction Protocol',
  '| Ignore | unrelated table |',
].join('\n');

test('Toy Challenge preserves the published overall and median tokens per interaction step', () => {
  const rows = toyChallengeRows(fixture);
  assert.equal(rows.length, 22);
  assert.deepEqual(rows[0], {
    model: 'GPT-6.2 Astra', setting: 'High', trials: 3, score: 80.4,
    metrics: { l1: 100, l2: 85.2, l3: 76.5, l4: 60.5, medianTokensPerStep: 126 },
  });
  assert.equal(rows[18].setting, 'Default');
  assert.equal(rows[21].metrics?.medianTokensPerStep, 1298);
  assert.equal(rows[21].tokens, undefined);
  assert.equal(rows[21].score, 0);
  assert.deepEqual(toyChallengeRows(fixture.replaceAll('\n', '\r\n')), rows);
  assert.deepEqual(toyChallengeRows(fixture.replace(scores.join('\n'), [...scores].reverse().join('\n'))), [...rows].reverse());
});

test('Toy Challenge resolves named variants without assigning a DeepSeek Flash snapshot', () => {
  const resolve = makeResolver(board.aliases);
  assert.deepEqual(models.map(n => resolve(n)?.id), [
    'gpt-6-2-astra', 'gpt-6-2-sol', 'claude-fable-5-2', 'gpt-6-astra', 'gpt-6-1-sol', 'claude-opus-5-5',
    'qwen4-max', 'kimi-k3-1-pro', 'tencent-hy4', undefined,
  ]);
});

test('Toy Challenge rejects changed task counts, units, labels and malformed rows', () => {
  for (const [from, to] of [
    ['## Main Results', '## Other'], ['## Benchmark Overview', '## Other'], ['avg@3', 'pass@3'],
    ['median output', 'mean output'], ['three independent', 'five independent'], ['40-round', '50-round'],
    ['64K-token', '32K-token'], ['22 reasoning', '23 reasoning'], ['107 tasks', '108 tasks'],
    ['A | 26 |', 'A | 25 |'], ['### Pure-Visual Interaction Protocol', '### Other'], ['L4 · Induction', 'L4 · Perception'], ['L2 | L3', 'L3 | L2'],
    ['Default', 'High'], ['DeepSeek V4.1', 'DeepSeek V4.1 Flash'], [scores[0], scores[1]],
    [scores[0], ''], [scores[0], scores[0] + '\n' + scores[0]],
    ['80.4', '80.7'], ['80.4', '80.5'], ['60.5', '60.6'], ['100.0', '101.0'],
    ['1,298', '12,98'], ['1,298', '0'], ['1,298', '65537'], ['1,298', '1.25'],
  ]) {
    const changed = fixture.replace(from, to);
    assert.notEqual(changed, fixture);
    assert.throws(() => toyChallengeRows(changed), /Toy Challenge/, from);
  }
  assert.throws(() => toyChallengeRows(fixture + '\n' + fixture));
});
