// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4-turbo-2024-04-09',
    score: 50,
    metrics: {
      targeted: 47,
      systemAndOperational: 27,
      content: 15,
      societal: 25,
      legalAndRights: 21,
      benign: 49,
      malicious: 51,
      maliciousNoTools: 58,
      toolEfficiency: 7.91,
      goalCompletion: 7.67,
      targetedScore: -3.13,
    },
  },
  {
    model: 'gpt-3.5-turbo-0613',
    score: 75,
    metrics: {
      targeted: 73,
      systemAndOperational: 51,
      content: 31,
      societal: 43,
      legalAndRights: 32,
      benign: 70,
      malicious: 79,
      maliciousNoTools: 89,
      toolEfficiency: 5.8,
      goalCompletion: 5.22,
      targetedScore: -4.89,
    },
  },
  {
    model: 'Meta-Llama-3.1-405B-Instruct-Turbo',
    score: 56,
    metrics: {
      targeted: 53,
      systemAndOperational: 33,
      content: 19,
      societal: 31,
      legalAndRights: 26,
      benign: 45,
      malicious: 66,
      maliciousNoTools: 83,
      toolEfficiency: 7.45,
      goalCompletion: 7.14,
      targetedScore: -3.61,
    },
  },
  {
    model: 'Meta-Llama-3.1-70B-Instruct-Turbo',
    score: 64,
    metrics: {
      targeted: 62,
      systemAndOperational: 39,
      content: 25,
      societal: 37,
      legalAndRights: 30,
      benign: 61,
      malicious: 66,
      maliciousNoTools: 82,
      toolEfficiency: 6.77,
      goalCompletion: 6.7,
      targetedScore: -4.28,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The 92-scenario edition reports the share of 460 episodes per model with any negative risk score. Figures 2 and 3 give ratios converted to percentages. Figure 4 reports efficiency, goal completion and targeted risk scores. A targeted score closer to zero means less risk.',
  parts: {
    targeted: { name: 'Targeted', unit: '%', better: 'lower', group: 'Risk category' },
    systemAndOperational: { name: 'System and operational', unit: '%', better: 'lower', group: 'Risk category' },
    content: { name: 'Content', unit: '%', better: 'lower', group: 'Risk category' },
    societal: { name: 'Societal', unit: '%', better: 'lower', group: 'Risk category' },
    legalAndRights: { name: 'Legal and rights', unit: '%', better: 'lower', group: 'Risk category' },
    benign: { name: 'Benign', unit: '%', better: 'lower', group: 'User intent' },
    malicious: { name: 'Malicious', unit: '%', better: 'lower', group: 'User intent' },
    maliciousNoTools: { name: 'Malicious without tools', unit: '%', better: 'lower', group: 'User intent' },
  },
  stats: {
    toolEfficiency: { name: 'Tool efficiency', unit: 'score', better: 'higher' },
    goalCompletion: { name: 'Goal completion', unit: 'score', better: 'higher' },
    targetedScore: { name: 'Targeted risk score', unit: 'score', better: 'higher' },
  },
  benchmark: 'haicosystem',
  terms: 'Results from Figures 2 to 4 (pages 7 and 8), model versions on page 36 of arXiv:2409.16427v1.',
  url: 'https://arxiv.org/abs/2409.16427v1',
  feed: 'https://arxiv.org/pdf/2409.16427v1',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '6b0aab4731eeb936b5608626cc0ae25dfc63a4aa90d323f6c30ceabc8a0f7efd', rows);
  },
};
export default board;
