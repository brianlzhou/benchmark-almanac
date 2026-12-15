import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 1 (S3.T1) Overall row 9, Top and Worst Performance. Appendix Table 4 (A5.T4) Overall row 20. See paragraph 60, Tables 5 and 6.
const rows: LeaderboardRow[] = [
  {
    model: 'EVA02 ViT E 14 (UniBench, variant unspecified)',
    setting: 'Overall by benchmark type',
    score: 61.2,
    metrics: { capabilityOverall: 58 },
    link: 'https://arxiv.org/html/2408.04810#S3.T1',
  },
  {
    model: 'DataComp ViT B 32 (UniBench, variant unspecified)',
    setting: 'Overall by benchmark type',
    score: 12.1,
    metrics: { capabilityOverall: 11.3 },
    link: 'https://arxiv.org/html/2408.04810#S3.T1',
  },
];

const board: Leaderboard = {
  benchmark: 'meta-unibench',
  url: 'https://arxiv.org/abs/2408.04810',
  feed: 'https://arxiv.org/html/2408.04810',
  terms: 'Results from arXiv:2408.04810.',
  static: 'paper',
  headline:
    'We use the two published Overall percentages for UniBench’s benchmark types in Table 1 and retain the capability-based overall percentages from Table 4 separately.',
  stats: { capabilityOverall: { name: 'Overall by capability', unit: '%', better: 'higher' } },
  async fetch() {
    return paperChartRows(board.feed, '1bbe8104c63be82403d6b92b1353c9b091e379a240b3f12dfc734e89c07e05bc', rows);
  },
};
export default board;
