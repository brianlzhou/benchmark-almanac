import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF §3, Figure 2a and Dataset Subsets, p. 4. §4 Table 1, p. 5, First Failure through Last Success.
const rows: PaperComponents[] = [
  {
    model: 'GPT-3.5-Turbo-0301',
    metrics: { firstFail: 10.86, lastFail: 12.41, firstPass: 44.84, lastPass: 47.4 },
    setting: '200 samples per prompt · pass@1',
    trials: 200,
    link: 'https://arxiv.org/pdf/2306.04556v1#page=5',
  },
  {
    model: 'Replit-Code-v1',
    metrics: { firstFail: 3.84, lastFail: 2.83, firstPass: 33.62, lastPass: 18.33 },
    setting: '200 samples per prompt · pass@1',
    trials: 200,
    link: 'https://arxiv.org/pdf/2306.04556v1#page=5',
    params: 2.7,
  },
  {
    model: 'SantaCoder',
    metrics: { firstFail: 2.08, lastFail: 2.11, firstPass: 30.87, lastPass: 21.71 },
    setting: '200 samples per prompt · pass@1',
    trials: 200,
    link: 'https://arxiv.org/pdf/2306.04556v1#page=5',
    params: 1.1,
  },
  {
    model: 'StarChat-Alpha',
    metrics: { firstFail: 10.1, lastFail: 8.78, firstPass: 63.58, lastPass: 51.06 },
    setting: '200 samples per prompt · pass@1',
    trials: 200,
    link: 'https://arxiv.org/pdf/2306.04556v1#page=5',
    params: 15.5,
  },
  {
    model: 'StarCoderBase',
    metrics: { firstFail: 7.82, lastFail: 6.74, firstPass: 65.28, lastPass: 51.74 },
    setting: '200 samples per prompt · pass@1',
    trials: 200,
    link: 'https://arxiv.org/pdf/2306.04556v1#page=5',
    params: 15.5,
  },
];

const board: Leaderboard = {
  benchmark: 'studenteval',
  url: 'https://arxiv.org/abs/2306.04556v1',
  feed: 'https://arxiv.org/pdf/2306.04556',
  terms: 'Results from arXiv:2306.04556.',
  static: 'paper',
  headline:
    'We average the four published StudentEval pass@1 percentages equally across the first and last success and failure subsets in Table 1.',
  parts: {
    firstFail: { name: 'First Failure', group: 'Student prompt subset', unit: '%', better: 'higher' },
    lastFail: { name: 'Last Failure', group: 'Student prompt subset', unit: '%', better: 'higher' },
    firstPass: { name: 'First Success', group: 'Student prompt subset', unit: '%', better: 'higher' },
    lastPass: { name: 'Last Success', group: 'Student prompt subset', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '00ae4598ddcc915ad16b0f71ea442de86585cb52e4115b12f6cc88fe998581a3',
      completePaperScores(rows, { kind: 'mean', keys: ['firstFail', 'lastFail', 'firstPass', 'lastPass'] }),
    );
  },
};
export default board;
