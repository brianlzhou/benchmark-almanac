// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-3.5 Turbo (snapshot unspecified)',
    score: 44.0,
    setting: 'Up to 10 attempts with verifier feedback, early stop on success, temperature 0.3, maximum 4,096 tokens',
    metrics: { margin: 1.8 },
  },
  {
    model: 'GPT-4 Turbo (snapshot unspecified)',
    score: 59.8,
    setting: 'Up to 10 attempts with verifier feedback, early stop on success, temperature 0.3, maximum 4,096 tokens',
    metrics: { margin: 1.8 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 59.3,
    setting: 'Up to 10 attempts with verifier feedback, early stop on success, temperature 0.3, maximum 4,096 tokens',
    metrics: { margin: 1.8 },
  },
  {
    model: 'Claude 3 Opus',
    score: 67.8,
    setting: 'Up to 10 attempts with verifier feedback, early stop on success, temperature 0.3, maximum 4,096 tokens',
    metrics: { margin: 1.7 },
  },
  {
    model: 'CodeLlama-7b-Instruct-hf',
    score: 28.0,
    setting: 'Up to 10 attempts with verifier feedback, early stop on success, temperature 0.3, maximum 4,096 tokens',
    metrics: { margin: 1.6 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 3 gives the percentage of 782 programs verified within ten attempts. The authors report an uncertainty margin without specifying its type.',
  stats: { margin: { name: 'Reported ± margin (percentage points)', unit: 'score' } },
  benchmark: 'dafnybench',
  terms: 'Results from Table 3 (PDF p. 6) of arXiv:2406.08467. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2406.08467',
  feed: 'https://arxiv.org/pdf/2406.08467',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '99c6342f07c07e729136c29a9dc42f44afdf214c1910f2d820dcb6b5dee74c9d', rows);
  },
};
export default board;
