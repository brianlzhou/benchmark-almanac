// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'o3',
    score: 54.62,
    metrics: {
      remediation: 54.6,
      remediationSd: 48.67,
      remediationQ1: 0.0,
      remediationMedian: 90.0,
      remediationQ3: 100.0,
      explanation: 55.46,
      explanationSd: 49.41,
      explanationQ1: 0.0,
      explanationMedian: 100.0,
      explanationQ3: 100.0,
      other: 54.21,
      otherSd: 48.4,
      otherQ1: 0.0,
      otherMedian: 83.33,
      otherQ3: 100.0,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The overall mean for o3 comes from Table 4a. Tables 4b to 4d give category statistics. The prose and the table disagree on the other five models.',
  parts: {
    remediation: { name: 'Remediation', unit: '%' },
    explanation: { name: 'Explanation', unit: '%' },
    other: { name: 'Other', unit: '%' },
  },
  stats: {
    remediationSd: { name: 'Remediation standard deviation', unit: '%' },
    remediationQ1: { name: 'Remediation 25th percentile', unit: '%' },
    remediationMedian: { name: 'Remediation median', unit: '%' },
    remediationQ3: { name: 'Remediation 75th percentile', unit: '%' },
    explanationSd: { name: 'Explanation standard deviation', unit: '%' },
    explanationQ1: { name: 'Explanation 25th percentile', unit: '%' },
    explanationMedian: { name: 'Explanation median', unit: '%' },
    explanationQ3: { name: 'Explanation 75th percentile', unit: '%' },
    otherSd: { name: 'Other standard deviation', unit: '%' },
    otherQ1: { name: 'Other 25th percentile', unit: '%' },
    otherMedian: { name: 'Other median', unit: '%' },
    otherQ3: { name: 'Other 75th percentile', unit: '%' },
  },
  benchmark: 'vader-vuln',
  terms: 'Results from Table 4 on page 8 of arXiv:2505.19395. The authors list CC BY-NC-SA 4.0.',
  url: 'https://arxiv.org/abs/2505.19395',
  feed: 'https://arxiv.org/pdf/2505.19395',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '9ad79b1cd0ecf1648b9da69c575c8f008b11995a10e05b5c1bc852fc18746120', rows);
  },
};
export default board;
