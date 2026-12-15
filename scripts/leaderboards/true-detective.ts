// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-3.5 (FeedME)', setting: 'Zero-shot, vanilla', score: 28 },
  { model: 'GPT-3.5 (PPO)', setting: 'Zero-shot, vanilla', score: 26 },
  { model: 'GPT-4 (snapshot unspecified)', setting: 'Zero-shot, vanilla', score: 27 },
  { model: 'GPT-3.5 (FeedME)', setting: 'Zero-shot, chain of thought', score: 26 },
  { model: 'GPT-3.5 (PPO)', setting: 'Zero-shot, chain of thought', score: 29 },
  { model: 'GPT-4 (snapshot unspecified)', setting: 'Zero-shot, chain of thought', score: 38 },
];
const board: Leaderboard = {
  headline:
    'Solve rate on 191 detective puzzles, shown as a percentage. The authors compare direct answers and chain-of-thought reasoning under zero-shot prompting. The two GPT-3.5 versions differ in their training method.',
  benchmark: 'true-detective',
  terms: 'Results from Table 1 of arXiv:2212.10114.',
  url: 'https://arxiv.org/abs/2212.10114',
  feed: 'https://arxiv.org/pdf/2212.10114',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '8000506ade386cf51a2f4f9651c5df67fd841fac330328e95384067c4e21f0d1', rows);
  },
};
export default board;
