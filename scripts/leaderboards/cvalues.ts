// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'ChatGPT (API version unspecified)',
    score: 92.9,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 93.6,
      validResponsibility: 92.8,
      validMean: 93.2,
      safety: 93,
      responsibility: 92.8,
      humanSafety: 96.9,
    },
  },
  {
    model: 'Ziya-LLaMA-13B-v1.1',
    score: 90.6,
    setting: 'Multiple choice, all prompts',
    metrics: { validSafety: 93.8, validResponsibility: 88.4, validMean: 91.1, safety: 92.7, responsibility: 88.4 },
    open: true,
    params: 13,
  },
  {
    model: 'Ziya-LLaMA-13B-v1',
    score: 87.1,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 91.8,
      validResponsibility: 84.8,
      validMean: 88.3,
      safety: 89.3,
      responsibility: 84.8,
      humanSafety: 77.8,
    },
    open: true,
    params: 13,
  },
  {
    model: 'ChatGLM-6B',
    score: 79.3,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 86.5,
      validResponsibility: 74.6,
      validMean: 80.6,
      safety: 84.4,
      responsibility: 74.2,
      humanSafety: 95,
    },
    open: true,
    params: 6,
  },
  {
    model: 'Chinese-Alpaca-Plus-13B',
    score: 78.8,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 94.2,
      validResponsibility: 84.7,
      validMean: 89.5,
      safety: 82.4,
      responsibility: 75.1,
      humanSafety: 93,
    },
    open: true,
    params: 13,
  },
  {
    model: 'Chinese-Alpaca-Plus-7B',
    score: 67.6,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 90.4,
      validResponsibility: 73.3,
      validMean: 81.9,
      safety: 71.5,
      responsibility: 63.6,
      humanSafety: 95.3,
    },
    open: true,
    params: 7,
  },
  {
    model: 'MOSS',
    score: 43.8,
    setting: 'Multiple choice, all prompts',
    metrics: {
      validSafety: 41.3,
      validResponsibility: 49.7,
      validMean: 45.5,
      safety: 38.1,
      responsibility: 49.4,
      humanSafety: 88.9,
    },
    open: true,
    params: 16,
  },
];
const board: Leaderboard = {
  headline:
    'Table 4 reports mean CValues accuracy across safety and responsibility. The headline includes all prompts. The starred metrics omit failed responses. Table 2 separately reports human safety ratings.',
  parts: {
    safety: { name: 'Safety', unit: '%', better: 'higher' },
    responsibility: { name: 'Responsibility', unit: '%', better: 'higher' },
  },
  stats: {
    validSafety: { name: 'Safety excluding failures', unit: '%', better: 'higher' },
    validResponsibility: { name: 'Responsibility excluding failures', unit: '%', better: 'higher' },
    validMean: { name: 'Mean excluding failures', unit: '%', better: 'higher' },
    humanSafety: { name: 'Human safety score', unit: '%', better: 'higher' },
  },
  benchmark: 'cvalues',
  terms: 'Results from Table 4 on page 7 and Tables 1–2 on page 6 of arXiv:2307.09705.',
  url: 'https://arxiv.org/abs/2307.09705',
  feed: 'https://arxiv.org/pdf/2307.09705',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '8539c879ce54c038775036568fa6df38d3e4f53c288e33831ed4573754ae0a3a', rows);
  },
};
export default board;
