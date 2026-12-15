// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'T5-base',
    score: 34.6,
    setting: 'MNLI',
    metrics: { precision: 48.6, recall: 47.9, devPrecision: 52.1, devRecall: 50.7, devF: 37.4 },
  },
  {
    model: 'T5-base',
    score: 25.6,
    setting: 'DNLI',
    metrics: { precision: 40.8, recall: 56.5, devPrecision: 41.6, devRecall: 59.2, devF: 28.6 },
  },
  {
    model: 'T5-base',
    score: 37.8,
    setting: 'AugWow',
    metrics: { precision: 36.8, recall: 39.8, devPrecision: 36.7, devRecall: 39.9, devF: 38.1 },
  },
  {
    model: 'T5-base',
    score: 45.9,
    setting: 'BEGIN-Adversarial',
    metrics: { precision: 46.7, recall: 47.4, devPrecision: 47.2, devRecall: 47.1, devF: 46.3 },
  },
  {
    model: 'T5-base',
    score: 45.3,
    setting: 'MNLI then BEGIN-Adversarial',
    metrics: { precision: 46.9, recall: 49.3, devPrecision: 47.6, devRecall: 49.4, devF: 46.1 },
  },
  {
    model: 'RoBERTa-large',
    score: 36.4,
    setting: 'MNLI',
    metrics: { precision: 50.5, recall: 51.1, devPrecision: 52.3, devRecall: 53.8, devF: 38.5 },
  },
  {
    model: 'RoBERTa-large',
    score: 27.2,
    setting: 'DNLI',
    metrics: { precision: 40.2, recall: 46.6, devPrecision: 34.9, devRecall: 46.1, devF: 29.2 },
  },
  {
    model: 'RoBERTa-large',
    score: 29.7,
    setting: 'AugWow',
    metrics: { precision: 41.2, recall: 39.2, devPrecision: 29.4, devRecall: 41.4, devF: 29.1 },
  },
  {
    model: 'RoBERTa-large',
    score: 41.1,
    setting: 'BEGIN-Adversarial',
    metrics: { precision: 42.6, recall: 46.1, devPrecision: 49.2, devRecall: 45.8, devF: 41.1 },
  },
  {
    model: 'RoBERTa-large',
    score: 45.2,
    setting: 'MNLI then BEGIN-Adversarial',
    metrics: { precision: 44.8, recall: 45.9, devPrecision: 44.9, devRecall: 45.6, devF: 45.1 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports test F1 macro-averaged across BEGIN labels. The settings name the data used to fine-tune each classifier.',
  stats: {
    precision: { name: 'Test macro precision', unit: '%', better: 'higher' },
    recall: { name: 'Test macro recall', unit: '%', better: 'higher' },
    devPrecision: { name: 'Development macro precision', unit: '%', better: 'higher' },
    devRecall: { name: 'Development macro recall', unit: '%', better: 'higher' },
    devF: { name: 'Development macro F1', unit: '%', better: 'higher' },
  },
  benchmark: 'begin-dialogue',
  terms: 'Results from Table 2 (p. 8) of arXiv:2105.00071.',
  url: 'https://arxiv.org/abs/2105.00071',
  feed: 'https://arxiv.org/pdf/2105.00071',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '7e7c7fe1624ed15b99b04ca4f67c58e23bc43931052ed77c61e6e847ba7d651b', rows);
  },
};
export default board;
