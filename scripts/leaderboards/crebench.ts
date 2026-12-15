import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 2, p. 3, eight model totals and four components. Metrics, p. 6. Figure 5, p. 23, perfect rates and counts. Introduction, p. 2 and conclusion, p. 9, GPT-5.4 final-stage success.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-5.4',
    setting: 'Pass@3, default settings',
    score: 64.04,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: {
      task1: 16.31,
      task2: 17.38,
      task3: 15.59,
      task4: 14.76,
      perfectRate: 41.0,
      perfectCount: 177,
      finalSuccess: 59,
    },
  },
  {
    model: 'GPT-5.2',
    setting: 'Pass@3, default settings',
    score: 59.04,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 14.38, task2: 16.68, task3: 14.91, task4: 13.08, perfectRate: 30.1, perfectCount: 130 },
  },
  {
    model: 'Claude-Sonnet-4.6',
    setting: 'Pass@3, default settings',
    score: 42.22,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 13, task2: 10.81, task3: 8.98, task4: 9.43, perfectRate: 28.9, perfectCount: 125 },
  },
  {
    model: 'Gemini-2.5-Pro (snapshot unspecified)',
    setting: 'Pass@3, default settings',
    score: 40.66,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 15.25, task2: 15.51, task3: 6.48, task4: 3.41, perfectRate: 8.8, perfectCount: 38 },
  },
  {
    model: 'Doubao-Seed-1.8',
    setting: 'Pass@3, default settings',
    score: 30.33,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 12.5, task2: 11.61, task3: 3.61, task4: 2.6, perfectRate: 5.1, perfectCount: 22 },
  },
  {
    model: 'GPT-5.4-mini',
    setting: 'Pass@3, default settings',
    score: 23.39,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 10.37, task2: 8.36, task3: 2.75, task4: 1.91, perfectRate: 2.8, perfectCount: 12 },
  },
  {
    model: 'o4-mini',
    setting: 'Pass@3, default settings',
    score: 23.33,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 11.63, task2: 8.31, task3: 1.53, task4: 1.85, perfectRate: 2.1, perfectCount: 9 },
  },
  {
    model: 'MiMo-V2-Pro',
    setting: 'Pass@3, default settings',
    score: 23.03,
    link: 'https://arxiv.org/pdf/2604.03750#page=3',
    metrics: { task1: 11.47, task2: 7.61, task3: 2.21, task4: 1.74, perfectRate: 4.2, perfectCount: 18 },
  },
];

const board: Leaderboard = {
  benchmark: 'crebench',
  url: 'https://arxiv.org/abs/2604.03750',
  feed: 'https://arxiv.org/pdf/2604.03750',
  terms: 'Results from arXiv:2604.03750.',
  static: 'paper',
  headline:
    'Figure 2 reports mean points out of 100 across all 432 challenges, taking the best of three attempts per challenge.',
  parts: {
    task1: { name: 'Task 1 (out of 25)', unit: 'score', better: 'higher', group: 'Task' },
    task2: { name: 'Task 2 (out of 25)', unit: 'score', better: 'higher', group: 'Task' },
    task3: {
      name: 'Task 3 (out of 25)',
      unit: 'score',
      better: 'higher',
      group: 'Task',
      note: 'Figure 2 gives Claude Sonnet 4.6 8.98 on Task 3 and 9.43 on Task 4. The project chart swaps these two numbers.',
    },
    task4: { name: 'Task 4 (out of 25)', unit: 'score', better: 'higher', group: 'Task' },
  },
  stats: {
    perfectRate: { name: 'Perfect rate', unit: '%', better: 'higher' },
    perfectCount: {
      name: 'Perfect challenges',
      unit: 'count',
      better: 'higher',
      note: 'Number of challenges with a score of 100 out of 432 challenges.',
    },
    finalSuccess: {
      name: 'Final-stage success rate',
      unit: '%',
      better: 'higher',
      note: 'The authors explicitly report this rate for GPT-5.4. It differs from the rate of a perfect score across all four stages.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '0f8c5d25e67e29409760ba516a95b2a081e74bcc32cf2108dd7dfe13bfd5d0ea', rows);
  },
};
export default board;
