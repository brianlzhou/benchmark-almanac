import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 4, Accuracy on the authors’ 1,000-pair test set. Procedure and quantitative evaluation paragraphs. Table 8 for the concurrent detector.
const rows: LeaderboardRow[] = [
  {
    model: 'WNC · BERT delete',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 92.43, fluency: -0.253, bias: -0.324, meaning: 1.108 },
    score: 38.19,
  },
  {
    model: 'WNC · BERT substitution',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 92.51, fluency: -0.233, bias: -0.327, meaning: 1.139 },
    score: 36.57,
  },
  {
    model: 'WNC · Delete Retrieve',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 88.46, fluency: -0.209, bias: -0.456, meaning: 1.294 },
    score: 14.5,
  },
  {
    model: 'WNC · Back Translation',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 84.95, fluency: -0.359, bias: -0.39, meaning: 1.126 },
    score: 9.92,
  },
  {
    model: 'WNC · Transformer',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 86.4, fluency: -0.259, bias: -0.458, meaning: 0.905 },
    score: 24.34,
  },
  {
    model: 'WNC · Seq2Seq',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 89.03, fluency: -0.423, bias: -0.436, meaning: 1.294 },
    score: 23.93,
  },
  { model: 'WNC · Base', setting: 'Single-word test · rewrite', metrics: { bleu: 89.13 }, score: 24.01 },
  { model: 'WNC · Base + loss', setting: 'Single-word test · rewrite', metrics: { bleu: 90.32 }, score: 24.1 },
  {
    model: 'WNC · Base + loss + pretraining',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 92.89 },
    score: 34.76,
  },
  {
    model: 'WNC · Concurrent',
    setting: 'Single-word test · rewrite',
    metrics: { bleu: 93.94, fluency: 0.132, bias: -0.423, meaning: 0.758, detect: 74.5 },
    score: 44.87,
  },
];

const board: Leaderboard = {
  benchmark: 'wiki-neutrality-corpus',
  url: 'https://arxiv.org/abs/1911.09709',
  feed: 'https://arxiv.org/html/1911.09709',
  terms: 'Results from arXiv:1911.09709.',
  static: 'paper',
  headline:
    'Published percentage of rewrites that exactly match Wikipedia editors on the paper’s 1,000 single-word test pairs. Detection accuracy is a separate diagnostic.',
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    fluency: { name: 'Human fluency', unit: 'score', better: 'higher' },
    bias: { name: 'Human bias', unit: 'score', better: 'lower' },
    meaning: { name: 'Human meaning change', unit: 'score', better: 'lower' },
    detect: { name: 'Detection accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '349b13015177548a2fb398e60f98270e5634c14bc121db5c3e04eb7d056ef817', rows);
  },
};
export default board;
