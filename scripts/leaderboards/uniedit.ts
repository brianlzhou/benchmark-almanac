// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT2-XL',
    setting: 'Before editing',
    score: 52.58,
    metrics: { reliability: 29.69, generality: 28.04, locality: 100.0, spread: 0.05 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'Before editing',
    score: 56.13,
    metrics: { reliability: 35.34, generality: 33.04, locality: 100.0, spread: 0.03 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'Before editing',
    score: 65.16,
    metrics: { reliability: 43.68, generality: 51.81, locality: 100.0, spread: 0.02 },
  },
  {
    model: 'GPT2-XL',
    setting: 'FT',
    score: 79.73,
    metrics: { reliability: 100.0, generality: 49.46, locality: 89.72, spread: 0.07 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'FT',
    score: 82.84,
    metrics: { reliability: 100.0, generality: 57.25, locality: 91.26, spread: 0.24 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'FT',
    score: 87.51,
    metrics: { reliability: 100.0, generality: 69.0, locality: 93.54, spread: 0.17 },
  },
  {
    model: 'GPT2-XL',
    setting: 'IKE',
    score: 86.58,
    metrics: { reliability: 99.93, generality: 76.46, locality: 83.35, spread: 0.12 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'IKE',
    score: 87.72,
    metrics: { reliability: 99.8, generality: 79.05, locality: 84.31, spread: 0.2 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'IKE',
    score: 87.95,
    metrics: { reliability: 93.54, generality: 89.52, locality: 80.79, spread: 0.3 },
  },
  {
    model: 'GPT2-XL',
    setting: 'ROME',
    score: 74.87,
    metrics: { reliability: 92.02, generality: 35.84, locality: 96.76, spread: 0.17 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'ROME',
    score: 80.24,
    metrics: { reliability: 98.98, generality: 45.33, locality: 96.41, spread: 0.05 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'ROME',
    score: 74.1,
    metrics: { reliability: 75.81, generality: 51.38, locality: 95.12, spread: 0.13 },
  },
  {
    model: 'GPT2-XL',
    setting: 'SERAC',
    score: 88.77,
    metrics: { reliability: 99.46, generality: 78.79, locality: 88.06, spread: 0.1 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'SERAC',
    score: 89.02,
    metrics: { reliability: 99.16, generality: 81.32, locality: 86.59, spread: 0.17 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'SERAC',
    score: 88.96,
    metrics: { reliability: 98.96, generality: 83.66, locality: 84.25, spread: 0.08 },
  },
  {
    model: 'GPT2-XL',
    setting: 'T-Patcher',
    score: 74.98,
    metrics: { reliability: 82.28, generality: 45.4, locality: 97.27, spread: 0.21 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'T-Patcher',
    score: 77.54,
    metrics: { reliability: 91.24, generality: 48.16, locality: 93.23, spread: 0.33 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'T-Patcher',
    score: 68.71,
    metrics: { reliability: 73.03, generality: 49.83, locality: 83.27, spread: 0.2 },
  },
  {
    model: 'GPT2-XL',
    setting: 'GRACE',
    score: 75.89,
    metrics: { reliability: 99.68, generality: 28.0, locality: 99.99, spread: 0.03 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'GRACE',
    score: 77.71,
    metrics: { reliability: 99.99, generality: 33.16, locality: 99.97, spread: 0.05 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'GRACE',
    score: 83.93,
    metrics: { reliability: 99.92, generality: 51.89, locality: 99.97, spread: 0.11 },
  },
  {
    model: 'GPT2-XL',
    setting: 'AlphaEdit',
    score: 75.12,
    metrics: { reliability: 92.26, generality: 37.2, locality: 95.9, spread: 0.3 },
  },
  {
    model: 'GPT-J-6B',
    setting: 'AlphaEdit',
    score: 80.43,
    metrics: { reliability: 99.77, generality: 43.91, locality: 97.6, spread: 0.31 },
  },
  {
    model: 'Llama-3.1-8B',
    setting: 'AlphaEdit',
    score: 79.3,
    metrics: { reliability: 84.09, generality: 55.1, locality: 98.72, spread: 0.24 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports average editing performance for three models before editing and with seven editors. Reliability, generality and locality are percentages. The paper gives a spread with each overall average.',
  parts: {
    reliability: { name: 'Reliability', unit: '%', better: 'higher' },
    generality: { name: 'Generality', unit: '%', better: 'higher' },
    locality: { name: 'Locality', unit: '%', better: 'higher' },
  },
  stats: { spread: { name: 'Spread', unit: '%' } },
  benchmark: 'uniedit',
  terms: 'Results from Table 2 on page 8 of arXiv:2505.12345.',
  url: 'https://arxiv.org/abs/2505.12345',
  feed: 'https://arxiv.org/pdf/2505.12345',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '3ed26fe15fa4c0b213c6eed0b1bb904561c67e5c5f84c8f24a0ca290069c4a7b', rows);
  },
};
export default board;
