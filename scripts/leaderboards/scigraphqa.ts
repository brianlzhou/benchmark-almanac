// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'BLIP2-2.7B',
    score: 0.007,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, no DePlot table',
    metrics: { bleu4: 0.003, rouge: 0.1 },
  },
  {
    model: 'DePlot+mPLUG-owl-7B',
    score: 0.037,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, DePlot table',
    metrics: { bleu4: 0.058, rouge: 0.22 },
  },
  {
    model: 'mPLUG-owl-7B',
    score: 0.04,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, no DePlot table',
    metrics: { bleu4: 0.062, rouge: 0.22 },
  },
  {
    model: 'LLaVa-7B',
    score: 0.048,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, no DePlot table',
    metrics: { bleu4: 0.07, rouge: 0.18 },
  },
  {
    model: 'LLaVa-13B',
    score: 0.08,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, no DePlot table',
    metrics: { bleu4: 0.07, rouge: 0.23 },
  },
  {
    model: 'OpenFlamingo v2-7B',
    score: 0.12,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, no DePlot table',
    metrics: { bleu4: 0.081, rouge: 0.22 },
  },
  {
    model: 'DePlot+LLaVa-13B',
    score: 0.153,
    setting: 'Zero-shot, no SciGraphQA fine-tuning, DePlot table',
    metrics: { bleu4: 0.106, rouge: 0.273 },
  },
  {
    model: 'DePlot + SciGraphQA-baseline (LLaVA-13B)',
    score: 0.268,
    setting: 'Zero-shot, SciGraphQA fine-tuning, DePlot table',
    metrics: { bleu4: 0.123, rouge: 0.31 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports CIDEr, BLEU-4 and ROUGE on the 3,000-example SciGraphQA test set. The authors compare CIDEr across zero-shot and fine-tuned models. DePlot adds an extracted data table to the prompt.',
  stats: {
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE', unit: 'score', better: 'higher' },
  },
  benchmark: 'scigraphqa',
  terms: 'Results from Table 2 on page 8, with evaluation details on pages 4 and 6 of arXiv:2308.03349.',
  url: 'https://arxiv.org/abs/2308.03349',
  feed: 'https://arxiv.org/pdf/2308.03349',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ddde11f3043b80d1cccc28ba53007c3c0f4671c0326f92b05d7d076476c7e0ab', rows);
  },
};
export default board;
