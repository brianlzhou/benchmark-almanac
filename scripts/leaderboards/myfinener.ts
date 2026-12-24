import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

export function publishedRows(): LeaderboardRow[] {
  return [
    // PDF page 6, Table 7. Only the neural systems report five-seed means and standard deviations.
    { model: 'CRF without POS', setting: 'Deterministic', score: 0.7523, metrics: { precision: 0.7791, recall: 0.7274, macro: 0.6372 }, trials: 1 },
    { model: 'CRF + POS', setting: 'Deterministic', score: 0.758, metrics: { precision: 0.7778, recall: 0.7392, macro: 0.6418, formal: 0.7613, spoken: 0.7493 }, trials: 1 },
    { model: 'CRF + fastText without POS', setting: 'Deterministic', score: 0.7604, metrics: { precision: 0.7823, recall: 0.7397, macro: 0.6391 }, trials: 1 },
    { model: 'CRF + fastText + POS', setting: 'Deterministic', score: 0.7606, metrics: { precision: 0.7758, recall: 0.7461, macro: 0.6402, formal: 0.763, spoken: 0.7543 }, trials: 1 },
    { model: 'BiLSTM-CRF random embeddings', setting: 'Five-seed mean', score: 0.6684, metrics: { precision: 0.6962, recall: 0.6447, macro: 0.5443, precisionSd: 0.0415, recallSd: 0.0206, microSd: 0.012, macroSd: 0.0153 }, trials: 5 },
    { model: 'BiLSTM-CRF + fastText fine-tuned', setting: 'Five-seed mean', score: 0.69, metrics: { precision: 0.737, recall: 0.6493, macro: 0.5629, precisionSd: 0.0224, recallSd: 0.0151, microSd: 0.0025, macroSd: 0.0134 }, trials: 5 },
    { model: 'BiLSTM-CRF + fastText frozen', setting: 'Five-seed mean', score: 0.5685, metrics: { precision: 0.6111, recall: 0.5326, macro: 0.3823, precisionSd: 0.0323, recallSd: 0.0132, microSd: 0.0085, macroSd: 0.012 }, trials: 5 },
    { model: 'mBERT NER-only', setting: 'Five-seed mean', score: 0.7935, metrics: { precision: 0.7879, recall: 0.7993, macro: 0.6734, precisionSd: 0.0082, recallSd: 0.011, microSd: 0.0061, macroSd: 0.0101 }, trials: 5 },
    { model: 'XLM-R Base NER-only', setting: 'Five-seed mean', score: 0.8173, metrics: { precision: 0.8054, recall: 0.8298, macro: 0.7166, precisionSd: 0.0103, recallSd: 0.007, microSd: 0.0054, macroSd: 0.012 }, trials: 5 },
    { model: 'XLM-R Large NER-only', setting: 'Five-seed mean', score: 0.8307, metrics: { precision: 0.8239, recall: 0.8376, macro: 0.7448, precisionSd: 0.0114, recallSd: 0.0076, microSd: 0.0086, macroSd: 0.0161 }, trials: 5 },
    { model: 'mBERT POS+NER', setting: 'Five-seed mean', score: 0.798, metrics: { precision: 0.7923, recall: 0.8037, macro: 0.673, precisionSd: 0.0134, recallSd: 0.0058, microSd: 0.0094, macroSd: 0.015 }, trials: 5 },
    { model: 'XLM-R Base POS+NER', setting: 'Five-seed mean', score: 0.813, metrics: { precision: 0.8074, recall: 0.8189, macro: 0.6939, precisionSd: 0.0084, recallSd: 0.0038, microSd: 0.0038, macroSd: 0.0079 }, trials: 5 },
    { model: 'XLM-R Large POS+NER', setting: 'Five-seed mean', score: 0.8319, metrics: { precision: 0.8206, recall: 0.8434, macro: 0.7492, precisionSd: 0.0102, recallSd: 0.0078, microSd: 0.0087, macroSd: 0.0154 }, trials: 5 },
    // PDF page 6, Table 8. The dagger identifies the annotation model. It does not specify a Gemini release.
    { model: 'Gemini-2.5-Flash', setting: 'Zero-shot', score: 0.7976, metrics: { usable: 99.73, precision: 0.7766, recall: 0.8197, macro: 0.7295 } },
    { model: 'Gemini-2.5-Flash', setting: 'Few-shot', score: 0.8036, metrics: { usable: 99.86, precision: 0.7762, recall: 0.833, macro: 0.7031 } },
    { model: 'Gemma-4-31B-IT', setting: 'Zero-shot', score: 0.7643, metrics: { usable: 97.83, precision: 0.7072, recall: 0.8315, macro: 0.6824 } },
    { model: 'Gemma-4-31B-IT', setting: 'Few-shot', score: 0.7546, metrics: { usable: 99.46, precision: 0.6868, recall: 0.8371, macro: 0.6691 } },
    { model: 'Gemma-SEA-LION-v4-27B-IT', setting: 'Zero-shot', score: 0.4488, metrics: { usable: 89.31, precision: 0.3985, recall: 0.5138, macro: 0.3976 } },
    { model: 'Gemma-SEA-LION-v4-27B-IT', setting: 'Few-shot', score: 0.6143, metrics: { usable: 98.51, precision: 0.5817, recall: 0.6508, macro: 0.4894 } },
    { model: 'Llama-3.3-70B-Instruct', setting: 'Zero-shot', score: 0.4713, metrics: { usable: 97.97, precision: 0.4954, recall: 0.4494, macro: 0.4281 } },
    { model: 'Llama-3.3-70B-Instruct', setting: 'Few-shot', score: 0.6074, metrics: { usable: 97.16, precision: 0.6143, recall: 0.6007, macro: 0.5202 } },
    { model: 'Qwen2.5-72B-Instruct', setting: 'Zero-shot', score: 0.4727, metrics: { usable: 88.09, precision: 0.4962, recall: 0.4514, macro: 0.3326 } },
    { model: 'Qwen2.5-72B-Instruct', setting: 'Few-shot', score: 0.5151, metrics: { usable: 88.63, precision: 0.5206, recall: 0.5098, macro: 0.4158 } },
    // PDF page 12, Table A8. Only C to C tests the full combined split. The two deterministic rows recur above.
    { model: 'BiLSTM-CRF + fastText fine-tuned', setting: 'Single seed, combined training', score: 0.6897, metrics: { formal: 0.7126, spoken: 0.6319 }, trials: 1 },
    { model: 'XLM-R Large NER-only', setting: 'Single seed, combined training', score: 0.8368, metrics: { formal: 0.8244, spoken: 0.8478 }, trials: 1 },
    { model: 'XLM-R Large POS+NER', setting: 'Single seed, combined training', score: 0.8459, metrics: { formal: 0.8307, spoken: 0.8551 }, trials: 1 },
  ];
}

const board: Leaderboard = {
  benchmark: 'myfinener',
  url: 'https://arxiv.org/abs/2612.39351v1',
  feed: 'https://arxiv.org/pdf/2612.39351v1',
  terms: 'Thu et al. publish Tables 7, 8 and A8 in the paper on arXiv. The reader checks the public PDF and uses only aggregate results.',
  static: 'paper',
  headline: 'Strict entity micro F1 on the combined Burmese test set. Both type and span must match. The paper reports usable output rates separately for prompted models.',
  aliasesOnly: true,
  parts: {
    formal: { name: 'Formal news', group: 'Domain' },
    spoken: { name: 'Spoken Burmese', group: 'Domain' },
  },
  stats: {
    precision: { name: 'Entity precision', unit: 'score', better: 'higher' },
    recall: { name: 'Entity recall', unit: 'score', better: 'higher' },
    macro: { name: 'Entity macro F1', unit: 'score', better: 'higher' },
    usable: { name: 'Usable outputs', unit: '%', note: 'The authors count API availability and output validation across all 739 test sentences.' },
    precisionSd: { name: 'Precision standard deviation', unit: 'score' },
    recallSd: { name: 'Recall standard deviation', unit: 'score' },
    microSd: { name: 'Micro F1 standard deviation', unit: 'score' },
    macroSd: { name: 'Macro F1 standard deviation', unit: 'score' },
  },
  preserveSpreadLabels: true,
  aliases: {
    'Gemma-4-31B-IT': 'gemma-4-31b-it',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch() {
    return paperChartRows(board.feed, 'f21604487be9a3ea9d35e4831c89816608d07d440031d77eeaaf66c1d910aee5', publishedRows());
  },
};

export default board;
