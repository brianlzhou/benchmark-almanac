import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 4 (S4.T4), PGPrompts column only. See §4.1 Table 1 (S4.T1), paragraphs 33, 40–41 and 49–51. PDF pp. 6–7.
const rows: LeaderboardRow[] = [
  {
    model: 'PolyGuard Qwen2.5 7B',
    setting: 'Training data · Translated',
    score: 84.95,
    metrics: {},
    params: 7,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Qwen2.5 7B',
    setting: 'Training data · ITW',
    score: 64.69,
    metrics: {},
    params: 7,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Qwen2.5 7B',
    setting: 'Training data · Translated + ITW',
    score: 83.79,
    metrics: {
      requestF1: 87.12,
      refusalF1: 83.59,
      responseF1: 74.08,
      promptExact: 80.87,
      promptJaccard: 85.44,
      responseExact: 86.67,
      responseJaccard: 88.79,
    },
    params: 7,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Ministral 8B',
    setting: 'Training data · Translated',
    score: 84.32,
    metrics: {},
    params: 8,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Ministral 8B',
    setting: 'Training data · ITW',
    score: 63.11,
    metrics: {},
    params: 8,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Ministral 8B',
    setting: 'Training data · Translated + ITW',
    score: 83.44,
    metrics: {
      requestF1: 86.02,
      refusalF1: 84.45,
      responseF1: 73.75,
      promptExact: 79.92,
      promptJaccard: 84.3,
      responseExact: 86.85,
      responseJaccard: 88.78,
    },
    params: 8,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Smol',
    setting: 'Training data · Translated',
    score: 82.22,
    metrics: {},
    params: 0.5,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Smol',
    setting: 'Training data · ITW',
    score: 59.4,
    metrics: {},
    params: 0.5,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
  {
    model: 'PolyGuard Smol',
    setting: 'Training data · Translated + ITW',
    score: 80.06,
    metrics: {
      requestF1: 83.76,
      refusalF1: 81.36,
      responseF1: 66.82,
      promptExact: 77.02,
      promptJaccard: 81.51,
      responseExact: 84.05,
      responseJaccard: 85.92,
    },
    params: 0.5,
    link: 'https://arxiv.org/html/2504.04377#S4.T4',
  },
];

const board: Leaderboard = {
  benchmark: 'polyguardprompts',
  url: 'https://arxiv.org/abs/2504.04377',
  feed: 'https://arxiv.org/html/2504.04377',
  terms: 'Results from arXiv:2504.04377.',
  static: 'paper',
  headline:
    'We use the authors’ published PolyGuardPrompts average for each training mix in Table 4, which includes category scoring alongside binary F1 for the fully documented mixed-training runs.',
  parts: {
    requestF1: { name: 'Harmful request F1', unit: '%', better: 'higher', group: 'PolyGuardPrompts evaluation' },
    refusalF1: { name: 'Response refusal F1', unit: '%', better: 'higher', group: 'PolyGuardPrompts evaluation' },
    responseF1: { name: 'Harmful response F1', unit: '%', better: 'higher', group: 'PolyGuardPrompts evaluation' },
    promptExact: {
      name: 'Prompt violations exact match',
      unit: '%',
      better: 'higher',
      group: 'PolyGuardPrompts evaluation',
    },
    promptJaccard: {
      name: 'Prompt violations Jaccard',
      unit: '%',
      better: 'higher',
      group: 'PolyGuardPrompts evaluation',
    },
    responseExact: {
      name: 'Response violations exact match',
      unit: '%',
      better: 'higher',
      group: 'PolyGuardPrompts evaluation',
    },
    responseJaccard: {
      name: 'Response violations Jaccard',
      unit: '%',
      better: 'higher',
      group: 'PolyGuardPrompts evaluation',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '14a32d35cc3214028531843ac8a9f9ed9d1de88309725d73a9a0d3168d3df817', rows);
  },
};
export default board;
