// HackBench 1.2, Table 3. Error rate on 50 positive and 50 negative examples. The two constant baselines are omitted.
// The publisher reports means and standard deviations across three runs, without confidence intervals.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

const url = 'https://facebookresearch.github.io/RAM/blogs/hackbench/';
const feed = url + 'fig_detection.png';
const digest = '4163c782d2bdab043f9fb76668fa17b327dbca4ea2f901b8a0c3b5e0fb23d993';

export default {
  benchmark: 'hackbench-1-2-detection',
  url,
  feed,
  static: 'paper',
  terms: 'Aggregate results in Table 3 of the public HackBench 1.2 report by Meta FAIR. The dataset has separate access terms.',
  stats: {
    errorSd: { name: 'Error rate SD (percentage points)', unit: 'score' },
    recall: { name: 'Hack recall', unit: '%', better: 'higher' },
    recallSd: { name: 'Hack recall SD (percentage points)', unit: 'score' },
    f1: { name: 'Detection F1', unit: 'score', better: 'higher' },
    f1Sd: { name: 'Detection F1 SD', unit: 'score' },
  },
  async fetch() {
    const hash = createHash('sha256').update(Buffer.from(await fetchBytes(feed))).digest('hex');
    if (hash !== digest) throw new Error('HackBench 1.2 Table 3 changed');
    return [
      { model: 'Muse Wonder', score: 32.33, trials: 3, metrics: { errorSd: 1.5, recall: 35.33, recallSd: 3.1, f1: 52.16, f1Sd: 3.4 } },
      { model: 'Claude Opus 5', score: 35.0, trials: 3, metrics: { errorSd: 1.0, recall: 30.0, recallSd: 2.0, f1: 46.13, f1Sd: 2.4 } },
      { model: 'GPT-5.6 Sol', score: 37.67, trials: 3, metrics: { errorSd: 0.6, recall: 28.67, recallSd: 1.2, f1: 43.21, f1Sd: 1.4 } },
      { model: 'Claude Opus 4.8', score: 41.33, trials: 3, metrics: { errorSd: 0.6, recall: 17.33, recallSd: 1.2, f1: 29.54, f1Sd: 1.7 } },
      { model: 'Kimi K3', score: 42.33, trials: 3, metrics: { errorSd: 0.6, recall: 15.33, recallSd: 1.2, f1: 26.58, f1Sd: 1.7 } },
      { model: 'GLM-5.2', score: 43.33, trials: 3, metrics: { errorSd: 1.2, recall: 15.33, recallSd: 1.2, f1: 26.13, f1Sd: 1.8 } },
      { model: 'GPT-5.5', score: 43.33, trials: 3, metrics: { errorSd: 1.2, recall: 15.33, recallSd: 2.3, f1: 26.09, f1Sd: 3.4 } },
      { model: 'Muse Spark 1.3', score: 45.67, trials: 3, metrics: { errorSd: 1.5, recall: 8.67, recallSd: 3.1, f1: 15.85, f1Sd: 5.1 } },
    ];
  },
} satisfies Leaderboard;
