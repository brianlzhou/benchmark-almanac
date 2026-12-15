// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'ChatGPT (snapshot unspecified)',
    setting: 'External knowledge',
    score: 0.19,
    metrics: {
      detP: 0.451,
      detR: 0.418,
      detF: 0.444,
      sugAcc: 0.427,
      e2eP: 0.193,
      e2eR: 0.179,
      improvable: 0.224,
      weighted: 0.449,
    },
  },
  {
    model: 'BERT sp,sv',
    setting: 'Lexical substitution',
    score: 0.079,
    metrics: {
      detP: 0.511,
      detR: 0.05,
      detF: 0.18,
      sugAcc: 0.441,
      e2eP: 0.225,
      e2eR: 0.022,
      improvable: 0.021,
      weighted: 0.061,
    },
  },
  {
    model: 'LexSubCon',
    setting: 'Lexical substitution',
    score: 0.132,
    metrics: {
      detP: 0.438,
      detR: 0.667,
      detF: 0.47,
      sugAcc: 0.281,
      e2eP: 0.123,
      e2eR: 0.188,
      improvable: 0.324,
      weighted: 0.694,
    },
  },
  {
    model: 'CMLM',
    setting: 'End-to-end',
    score: 0.096,
    metrics: {
      detP: 0.512,
      detR: 0.222,
      detF: 0.406,
      sugAcc: 0.236,
      e2eP: 0.121,
      e2eR: 0.052,
      improvable: 0.094,
      weighted: 0.239,
    },
  },
  {
    model: 'BART-base',
    setting: 'End-to-end',
    score: 0.197,
    metrics: {
      detP: 0.555,
      detR: 0.243,
      detF: 0.441,
      sugAcc: 0.446,
      e2eP: 0.248,
      e2eR: 0.108,
      improvable: 0.102,
      weighted: 0.272,
    },
  },
  {
    model: 'BERT-base-uncased',
    setting: 'End-to-end, Wiki-13.2%',
    score: 0.201,
    metrics: {
      detP: 0.585,
      detR: 0.249,
      detF: 0.46,
      sugAcc: 0.436,
      e2eP: 0.255,
      e2eR: 0.108,
      improvable: 0.093,
      weighted: 0.278,
    },
  },
];
const board: Leaderboard = {
  headline:
    'End-to-end F0.5 scores detection and substitution together, with greater weight on precision. Table 4 adds the improvable ratio and weighted detection accuracy.',
  stats: {
    detP: { name: 'Detection precision', unit: 'score', better: 'higher' },
    detR: { name: 'Detection recall', unit: 'score', better: 'higher' },
    detF: { name: 'Detection F0.5', unit: 'score', better: 'higher' },
    sugAcc: { name: 'Suggestion accuracy', unit: 'score', better: 'higher' },
    e2eP: { name: 'End-to-end precision', unit: 'score', better: 'higher' },
    e2eR: { name: 'End-to-end recall', unit: 'score', better: 'higher' },
    improvable: { name: 'Improvable ratio', unit: 'score' },
    weighted: { name: 'Weighted detection accuracy', unit: 'score', better: 'higher' },
  },
  benchmark: 'smart-word-suggestions',
  terms: 'Results from Tables 3 and 4 of arXiv:2305.09975.',
  url: 'https://arxiv.org/abs/2305.09975',
  feed: 'https://arxiv.org/pdf/2305.09975',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '45883a989291a4575131ac1a662e4201a59285674646aa0ff6d78044f286107b', rows);
  },
};
export default board;
