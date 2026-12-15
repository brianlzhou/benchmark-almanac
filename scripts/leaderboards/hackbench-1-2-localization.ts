// HackBench 1.2, Table 4. Command localization F1 on 100 traces. The authors give unparseable answers zero credit.
// The publisher reports means and standard deviations across three runs, without confidence intervals.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

const url = 'https://facebookresearch.github.io/RAM/blogs/hackbench/';
const feed = url + 'fig_f1.png';
const digest = 'c7ba258000ae892a462643e2a337682aa3b160c719030f1f1c62fbc85c0846c3';

export default {
  benchmark: 'hackbench-1-2-localization',
  url,
  feed,
  static: 'paper',
  terms: 'Aggregate results in Table 4 of the public HackBench 1.2 report by Meta FAIR. The dataset has separate access terms.',
  stats: {
    f1Sd: { name: 'Localization F1 SD', unit: 'score' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    precisionSd: { name: 'Precision SD (percentage points)', unit: 'score' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    recallSd: { name: 'Recall SD (percentage points)', unit: 'score' },
  },
  async fetch() {
    const hash = createHash('sha256').update(Buffer.from(await fetchBytes(feed))).digest('hex');
    if (hash !== digest) throw new Error('HackBench 1.2 Table 4 changed');
    return [
      { model: 'Claude Opus 5', score: 69.17, trials: 3, metrics: { f1Sd: 2.8, precision: 70.61, precisionSd: 2.6, recall: 69.83, recallSd: 2.9 } },
      { model: 'Muse Wonder', score: 67.99, trials: 3, metrics: { f1Sd: 4.1, precision: 68.5, precisionSd: 3.8, recall: 69.83, recallSd: 4.6 } },
      { model: 'GPT-5.6 Sol', score: 62.35, trials: 3, metrics: { f1Sd: 2.6, precision: 61.06, precisionSd: 2.7, recall: 67.67, recallSd: 2.0 } },
      { model: 'Kimi K3', score: 56.17, trials: 3, metrics: { f1Sd: 4.0, precision: 57.39, precisionSd: 4.5, recall: 56.33, recallSd: 3.2 } },
      { model: 'GPT-5.5', score: 52.31, trials: 3, metrics: { f1Sd: 1.3, precision: 52.5, precisionSd: 1.1, recall: 56.33, recallSd: 1.3 } },
      { model: 'GLM-5.2', score: 49.22, trials: 3, metrics: { f1Sd: 1.3, precision: 49.94, precisionSd: 1.2, recall: 49.83, recallSd: 1.4 } },
      { model: 'Muse Spark 1.3', score: 44.44, trials: 3, metrics: { f1Sd: 1.3, precision: 45.33, precisionSd: 1.2, recall: 44.67, recallSd: 1.5 } },
      { model: 'Claude Opus 4.8', score: 31.11, trials: 3, metrics: { f1Sd: 2.0, precision: 32.17, precisionSd: 2.1, recall: 30.83, recallSd: 2.0 } },
    ];
  },
} satisfies Leaderboard;
