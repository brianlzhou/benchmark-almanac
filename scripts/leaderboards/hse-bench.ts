import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section 4.2.3, IRAC Pipeline Evaluation, paragraph 64 and PDF page 9, lines 39–49. Figure 4a identifies the sources. Appendix Table 2 identifies the models.
const rows: LeaderboardRow[] = [
  {
    model: 'Claude 3.7 Sonnet',
    metrics: {},
    score: 68.06,
    setting: 'Full IRAC pipeline · composite multiple choice · Official platform',
    link: 'https://arxiv.org/html/2505.22959#S4.SS2.SSS3',
  },
  {
    model: 'DeepSeek-R1 (snapshot unspecified)',
    metrics: {},
    score: 68.42,
    setting: 'Full IRAC pipeline · composite multiple choice · Official platform',
    link: 'https://arxiv.org/html/2505.22959#S4.SS2.SSS3',
    params: 671,
  },
  {
    model: 'QwQ-32B',
    metrics: {},
    score: 61.6,
    setting: 'Full IRAC pipeline · composite multiple choice · Nebius',
    link: 'https://arxiv.org/html/2505.22959#S4.SS2.SSS3',
    params: 32,
  },
];

const board: Leaderboard = {
  benchmark: 'hse-bench',
  url: 'https://arxiv.org/abs/2505.22959',
  feed: 'https://arxiv.org/html/2505.22959',
  terms: 'Results from arXiv:2505.22959.',
  static: 'paper',
  headline:
    'The authors report average accuracy on composite multiple-choice questions covering all four IRAC phases across the four HSE-Bench sources.',
  async fetch() {
    return paperChartRows(board.feed, 'a5431a749a689243f65558eef3b6cc4bd0a9122cfcbaa30a085d1d6a07adb491', rows);
  },
};
export default board;
