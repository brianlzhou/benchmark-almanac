import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sportsRows } from '../../leaderboards/sports-qa-video.ts';
const names = [
  'BlindQA',
  'CoMem',
  'HME',
  'HGA (Jiang & Han, 2020)',
  'HQGA',
  'IGV',
  'MASN',
  'Baseline (Ours)',
  'AFT (Ours)',
];
const runs = [
  'Minigpt-4-7B',
  'Minigpt-4-7B (CoT)',
  'Chat-UniVi-7B',
  'Chat-UniVi-7B (CoT)',
  'Video-LLaVA-7B',
  'Video-LLaVA-7B (CoT)',
  'LLaVA-Video-Qwen2-7B',
  'Qwen2.5-7B',
  'Qwen2.5-3B',
  'Qwen2.5-3B-FT',
];
const pdf = [
  'Random S-A Random S-A Frequent LSTM Trans. LSTM Trans.',
  'Accuracy 12.0 34.0 22.0 60.4 60.1 60.5 60.1',
  'F1-score 20.0 22.1 23.4 55.4 55.1 55.5 55.1',
  'LSTM-based BlindQA, and',
  'Table 6 The results of different methods on Sports-QA.',
  'Basket. Foot. Volley. Gym FineG. Desc. Temp. Causal Counter.',
  ...['GloVe', 'BERT'].flatMap((e) =>
    names.map(
      (n, i) => (i === 0 ? e + ' ' : '') + n + ' 11.1 12.1 13.1 14.1 15.1 16.1 17.1 18.1 19.1 60.1 (+1.2) 55.1',
    ),
  ),
  'The best and second best results are bold',
  'Model Desc. Temp. Causal Counter. Acc.',
  'finetuning setting) on Sports-QA',
  ...runs.map((r, i) => r + ' 11.11 22.22 33.33 43.44 ' + (20 + i) + '.01'),
  'Fig. 6 Visualization of the predictions.',
].join('\n');
test('Sports-QA keeps embeddings separate and identifies the fine-tuned model', () => {
  const rows = sportsRows(pdf);
  assert.equal(rows.length, 28);
  assert.equal(rows[0].metrics?.lstmAccuracy, 60.4);
  assert.equal(rows[9].metrics?.lstmAccuracy, 60.5);
  assert.equal(rows[11].score, 60.1);
  assert.equal(rows[12].metrics?.causal, 18.1);
  assert.equal(rows.at(-1)?.score, 29.01);
  assert.equal(rows.at(-1)?.setting, 'Fine-tuned');
  assert.notEqual(rows.at(-2)?.model, rows.at(-1)?.model);
});
test('Sports-QA rejects partial comparisons and inconsistent embeddings', () => {
  for (const k of ['Qwen2.5-3B-FT', '11.1', '60.1', 'HGA', 'BERT']) assert.throws(() => sportsRows(pdf.replace(k, '')));
  assert.throws(() => sportsRows(pdf.replace('55.1', '55.2')));
});
