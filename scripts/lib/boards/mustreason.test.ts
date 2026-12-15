import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mustReasonRows } from '../../leaderboards/mustreason.ts';
const names = ['Video-LLaVA', 'VideoGPT+', 'ShareGPT4Video', 'LLaVA-Next-Video', 'Qwen2.5VL', 'VITA', 'Qwen2.5Omni'];
const captions = [
  'Llama-3.1-8B-Instruct',
  'Qwen3LM-8B',
  'Mistral-7B-Instruct-v0.3',
  'GPT-5',
  names[3],
  names[4],
  names[6],
];
const pdf = [
  'Acc F1 Acc F1 Acc F1 Acc F1 Acc F1',
  ...names.map(
    (n, i) =>
      n +
      ' (ref) ' +
      (i >= 5 ? 'T+V+A' : 'T+V') +
      ' 45.0 48.0 44.0 40.0 ' +
      ([0, 1, 2, 5].includes(i) ? '- -' : '33.1 34.6') +
      ' 60.0 61.0 57.7 58.4',
  ),
  'Table 2: Performance of Video-Language Models on Sarcasm Classification',
  'PragCoT w/o Dialogue Decoding 40.0 40.1',
  'PragCoT w/o Face Decoding 50.0 50.1',
  'PragCoT 57.7 58.4',
  'Table 3: Ablation of the Decoding step',
  ...captions.map((n) => n + ' 51.3 53.0'),
  'Table 5: Sarcasm classification performance',
].join('\n');
test('MUStReason retains both input settings and only the three reported in-context pairs', () => {
  const rows = mustReasonRows(pdf);
  assert.equal(rows.length, 38);
  assert.equal(rows.filter((r) => r.setting === 'In-context examples').length, 3);
  assert.equal(rows.filter((r) => r.trials === 3).length, 31);
  assert.deepEqual(rows[30].metrics, {
    accuracy: 57.7,
    withoutDialogueAccuracy: 40,
    withoutDialogueF1: 40.1,
    withoutFaceAccuracy: 50,
    withoutFaceF1: 50.1,
  });
  assert.equal(rows[30].score, 58.4);
  assert.equal(rows[37].score, 53);
  assert.equal(rows[37].metrics?.accuracy, 51.3);
});
test('MUStReason rejects lost metrics, missing descriptions and mismatched controls', () => {
  for (const altered of [
    pdf.replace('45.0 ', ''),
    pdf.replace('GPT-5 ', 'Unknown '),
    pdf.replace('PragCoT 57.7', 'PragCoT 55.7'),
    pdf.replace('33.1 34.6', '- -'),
  ])
    assert.throws(() => mustReasonRows(altered));
});
