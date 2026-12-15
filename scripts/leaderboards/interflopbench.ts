// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Qwen3-32B', score: 0.67, setting: 'Prompt 1', params: 32 },
  { model: 'Qwen3-32B', score: 0.86, setting: 'Prompt 2', params: 32 },
  { model: 'Qwen3-32B', score: 0.89, setting: 'Prompt 3', params: 32 },
  { model: 'Gemma 3 27B (variant unspecified)', score: 0.35, setting: 'Prompt 1', params: 27 },
  { model: 'Gemma 3 27B (variant unspecified)', score: 0.44, setting: 'Prompt 2', params: 27 },
  { model: 'Gemma 3 27B (variant unspecified)', score: 0.63, setting: 'Prompt 3', params: 27 },
];
const board: Leaderboard = {
  headline:
    'The figure captions report F1 for each prompt. Prompt 2 adds error definitions and Prompt 3 requires an explanation. Figure 3 reports individual category scores for the larger model panel.',
  benchmark: 'interflopbench',
  terms: 'Results from Figures 1 and 2 of arXiv:2606.31308. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2606.31308',
  feed: 'https://arxiv.org/pdf/2606.31308',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '5b4e296603ead580b1a3a34a4cda0f51f35ca24ad4e85678598cbeb5ac300243', rows);
  },
};
export default board;
