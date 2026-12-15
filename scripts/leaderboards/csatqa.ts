import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// HAE-RAE, CSAT-QA, Evaluation section. Four GPT results agree with the dataset card.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4 (snapshot unspecified)',
    setting: 'zero-shot, without the unique token pairs',
    score: 54.58,
    metrics: { gr: 40.0, li: 54.05, rch: 68.57, rcs: 59.46, rcss: 69.05, wr: 36.36 },
  },
  {
    model: 'GPT-4 (snapshot unspecified)',
    setting: 'zero-shot, with the unique token pairs',
    score: 54.37,
    metrics: { gr: 36.0, li: 56.76, rch: 68.57, rcs: 59.46, rcss: 69.05, wr: 36.36 },
  },
  {
    model: 'GPT-3.5-Turbo-16K (snapshot unspecified)',
    setting: 'zero-shot, without the unique token pairs',
    score: 24.32,
    metrics: { gr: 16.0, li: 32.43, rch: 42.86, rcs: 18.92, rcss: 35.71, wr: 0.0 },
  },
  {
    model: 'GPT-3.5-Turbo-16K (snapshot unspecified)',
    setting: 'zero-shot, with the unique token pairs',
    score: 26.29,
    metrics: { gr: 16.0, li: 35.14, rch: 42.86, rcs: 18.92, rcss: 35.71, wr: 9.09 },
  },
];

const board: Leaderboard = {
  benchmark: 'csatqa',
  url: 'https://github.com/guijinSON/hae-rae/blob/main/blog/CSAT-QA.md',
  feed: 'https://raw.githubusercontent.com/guijinSON/hae-rae/main/blog/CSAT-QA.md',
  terms: 'HAE-RAE publishes aggregate CSAT-QA results in its project blog and dataset card.',
  static: 'paper',
  headline:
    'The project’s blog and dataset card agree on these four averages. They disagree on a fifth run. Each setting indicates whether the authors used token pairs.',
  parts: {
    gr: { name: 'Grammar (GR)', group: 'Question group', unit: '%', better: 'higher' },
    li: { name: 'Literature (LI)', group: 'Question group', unit: '%', better: 'higher' },
    rch: { name: 'Reading Comprehension: Humanities (RCH)', group: 'Question group', unit: '%', better: 'higher' },
    rcs: { name: 'Reading Comprehension: Science (RCS)', group: 'Question group', unit: '%', better: 'higher' },
    rcss: {
      name: 'Reading Comprehension: Social Science (RCSS)',
      group: 'Question group',
      unit: '%',
      better: 'higher',
    },
    wr: { name: 'Writing (WR)', group: 'Question group', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '6053978ced329dfe0f847d64b136f97ad48b7863292f65f160d568bd7b5ea12c', rows);
  },
};
export default board;
