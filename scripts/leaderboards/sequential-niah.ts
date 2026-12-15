// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'claude-3-5-sonnet-20241022',
    score: 45.15,
    metrics: { errors: 1097, missingItems: 851, redundantItems: 177, incorrectItems: 222, wrongOrder: 276, others: 149 },
  },
  {
    model: 'gpt-4o-2024-08-06',
    score: 28.35,
    metrics: { errors: 1433, missingItems: 956, redundantItems: 338, incorrectItems: 249, wrongOrder: 189, others: 936 },
  },
  {
    model: 'GPT-4o-mini',
    score: 30.3,
    metrics: { errors: 1394, missingItems: 1111, redundantItems: 166, incorrectItems: 269, wrongOrder: 318, others: 135 },
  },
  {
    model: 'Gemini-1.5-Pro',
    score: 63.5,
    metrics: { errors: 730, missingItems: 471, redundantItems: 99, incorrectItems: 112, wrongOrder: 171, others: 118 },
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    score: 39.75,
    metrics: { errors: 1205, missingItems: 880, redundantItems: 112, incorrectItems: 262, wrongOrder: 371, others: 29 },
  },
  {
    model: 'Qwen2.5-72B-Instruct',
    score: 50.05,
    metrics: { errors: 999, missingItems: 724, redundantItems: 128, incorrectItems: 253, wrongOrder: 283, others: 10 },
  },
  {
    model: 'Qwen2.5-32B',
    score: 39.45,
    metrics: { errors: 1211, missingItems: 919, redundantItems: 136, incorrectItems: 303, wrongOrder: 391, others: 35 },
  },
  {
    model: 'Qwen2.5-7B',
    score: 34.8,
    metrics: { errors: 1304, missingItems: 994, redundantItems: 192, incorrectItems: 331, wrongOrder: 395, others: 28 },
  },
  {
    model: 'Qwen3-32B',
    score: 44.7,
    metrics: { errors: 1106, missingItems: 814, redundantItems: 193, incorrectItems: 289, wrongOrder: 322, others: 28 },
  },
  {
    model: 'Qwen3-14B',
    score: 37.65,
    metrics: { errors: 1247, missingItems: 912, redundantItems: 253, incorrectItems: 306, wrongOrder: 402, others: 35 },
  },
  {
    model: 'Qwen3-8B',
    score: 30.85,
    metrics: { errors: 1383, missingItems: 883, redundantItems: 401, incorrectItems: 536, wrongOrder: 433, others: 60 },
  },
];
const board: Leaderboard = {
  headline:
    'Accuracy is the share of 2,000 test cases answered correctly. Figure 4 prints seven accuracies. For the four smaller models in Figure 5, subtract the Table 8 error count from 2,000 and divide by 2,000. An answer can have several errors.',
  stats: {
    errors: { name: 'Incorrect samples', unit: 'count', better: 'lower' },
    missingItems: { name: 'Missing items', unit: 'count', better: 'lower' },
    redundantItems: { name: 'Redundant items', unit: 'count', better: 'lower' },
    incorrectItems: { name: 'Incorrect items', unit: 'count', better: 'lower' },
    wrongOrder: { name: 'Wrong order', unit: 'count', better: 'lower' },
    others: { name: 'Others', unit: 'count', better: 'lower' },
  },
  benchmark: 'sequential-niah',
  terms:
    'Results from Figures 4 and 5 on page 7 and Table 8 on page 12 of arXiv:2504.04713. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2504.04713',
  feed: 'https://arxiv.org/pdf/2504.04713',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '6b6521df5f9a1451cbcab04a2c2c9f50b382aaff45a8f5804c073adc5a1a70a6', rows);
  },
};
export default board;
