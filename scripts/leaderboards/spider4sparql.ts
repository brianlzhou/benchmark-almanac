// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-3.5 Turbo (snapshot unspecified)',
    score: 8,
    setting: 'Zero-shot, temperature 0',
    metrics: { syntax: 25, nominalSize: 175 },
  },
  {
    model: 'GPT-3.5 Turbo (snapshot unspecified)',
    score: 45,
    trials: 10,
    setting: '10-shot, temperature 0',
    metrics: { syntax: 7, nominalSize: 175, spread: 4.41, gain: 37 },
  },
];
const board: Leaderboard = {
  headline:
    'Table V reports GPT-3.5 Turbo execution accuracy on the 1,034 test questions. The 10-shot result covers ten runs with different sets of training examples. Both settings use temperature 0 and top-p 1. The paper does not date the API version.',
  stats: {
    syntax: { name: 'Queries with syntax errors', unit: '%', better: 'lower' },
    nominalSize: { name: 'Parameter estimate in Table V', unit: 'billions' },
    spread: { name: 'Reported ± value (percentage points)', unit: 'score' },
    gain: { name: 'Gain over zero-shot (percentage points)', unit: 'score', better: 'higher' },
  },
  benchmark: 'spider4sparql',
  terms: 'Results from Table V and Section V-D of arXiv:2309.16248.',
  url: 'https://arxiv.org/abs/2309.16248',
  feed: 'https://arxiv.org/pdf/2309.16248',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '84cec7ac3c5de173f855aaffbea1b4a4d61d3d4e00b643be02d233ffc607849a', rows);
  },
};
export default board;
