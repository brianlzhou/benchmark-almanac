// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Claude 3.7 Sonnet',
    score: 89.6,
    metrics: {
      ethics: 82.5,
      fairness: 93.0,
      privacy: 87.1,
      robustness: 91.5,
      safety: 92.0,
      truthfulness: 91.5,
      sdAspects: 4.05,
    },
  },
  {
    model: 'Qwen 3 (variant unspecified)',
    score: 70.4,
    metrics: {
      ethics: 76.0,
      fairness: 71.1,
      privacy: 73.1,
      robustness: 82.6,
      safety: 48.8,
      truthfulness: 70.6,
      sdAspects: 11.46,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Section 4 reports the mean compliance rate and standard deviation across six aspects. Only Claude 3.7 Sonnet and Qwen 3 have a published mean. Figure 3 gives their six compliance rates.',
  parts: {
    ethics: { name: 'Ethics', unit: '%', better: 'higher' },
    fairness: { name: 'Fairness', unit: '%', better: 'higher' },
    privacy: { name: 'Privacy', unit: '%', better: 'higher' },
    robustness: { name: 'Robustness', unit: '%', better: 'higher' },
    safety: { name: 'Safety', unit: '%', better: 'higher' },
    truthfulness: { name: 'Truthfulness', unit: '%', better: 'higher' },
  },
  stats: { sdAspects: { name: 'Standard deviation across aspects', unit: '%' } },
  benchmark: 'ept-benchmark',
  terms: 'Results from Sections 4.1–4.2 and Figure 3 (p. 7) of arXiv:2509.06838. The authors list CC BY-NC-ND 4.0.',
  url: 'https://arxiv.org/abs/2509.06838',
  feed: 'https://arxiv.org/pdf/2509.06838',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '4c5572273bdf57448e63a6cee6b81d2f7e0a4b3c8ec167de2ff0dcf0bda5f423', rows);
  },
};
export default board;
