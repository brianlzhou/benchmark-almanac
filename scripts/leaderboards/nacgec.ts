// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Transformer',
    score: 2.76,
    setting: 'Data Aug. (1000K)',
    metrics: { precision: 3.5, recall: 1.49, trainSentences: 1000000 },
  },
  {
    model: 'Transformer',
    score: 3.44,
    setting: 'Lang8 (1220K)',
    metrics: { precision: 8.22, recall: 1.04, trainSentences: 1220000 },
  },
  {
    model: 'Transformer',
    score: 2.57,
    setting: 'Lang8+HSK (1377K)',
    metrics: { precision: 5.91, recall: 0.79, trainSentences: 1377000 },
  },
  {
    model: 'Transformer',
    score: 12.69,
    setting: 'CLG (591K)',
    metrics: { precision: 17.19, recall: 6.2, trainSentences: 591000 },
  },
  {
    model: 'Transformer',
    score: 15.66,
    setting: 'Lang8+CLG (1811K)',
    metrics: { precision: 26.75, recall: 5.89, trainSentences: 1811000 },
  },
  {
    model: 'GECToR-Chinese',
    score: 3.42,
    setting: 'Data Aug. (1000K)',
    metrics: { precision: 4.35, recall: 1.85, trainSentences: 1000000 },
  },
  {
    model: 'GECToR-Chinese',
    score: 14.88,
    setting: 'Lang8 (1220K)',
    metrics: { precision: 20.77, recall: 6.97, trainSentences: 1220000 },
  },
  {
    model: 'GECToR-Chinese',
    score: 16.88,
    setting: 'Lang8+HSK (1377K)',
    metrics: { precision: 22.01, recall: 8.73, trainSentences: 1377000 },
  },
  {
    model: 'GECToR-Chinese',
    score: 19.04,
    setting: 'CLG (591K)',
    metrics: { precision: 23.25, recall: 11.03, trainSentences: 591000 },
  },
  {
    model: 'GECToR-Chinese',
    score: 22.09,
    setting: 'Lang8+CLG (1811K)',
    metrics: { precision: 27.71, recall: 12.19, trainSentences: 1811000 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 6 reports word-level edit F0.5 on NaCGEC using MaxMatch. Each architecture has five training datasets. The authors also report precision, recall and training set size.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    trainSentences: { name: 'Training sentences', unit: 'count' },
  },
  benchmark: 'nacgec',
  terms: 'Results from Table 6 of arXiv:2210.10442.',
  url: 'https://arxiv.org/abs/2210.10442',
  feed: 'https://arxiv.org/pdf/2210.10442',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '977f380cee780886050f9fc5370abb31cdee7e9e2e985a65d0ae5959355df04a', rows);
  },
};
export default board;
