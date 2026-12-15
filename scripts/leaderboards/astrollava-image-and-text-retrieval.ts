// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'CLIP Base Patch32', score: 21.2 },
  { model: 'CLIP Large Patch14', score: 28.8 },
  { model: 'CLIP Large Patch14-336', score: 31.6 },
  { model: 'ALIGN Base', score: 18.4 },
  { model: 'SigLIP 2 Base Patch16-256', score: 6.3 },
  { model: 'SigLIP 2 Large Patch16-384', score: 11.0 },
  { model: 'SigLIP 2 Giant Patch16-384', score: 13.2 },
  { model: 'TIPS Base Patch14', score: 6.9 },
  { model: 'TIPS Large Patch14', score: 8.9 },
  { model: 'TIPS Giant Patch14', score: 10.1 },
  { model: 'Voyage-3.5-multimodal', score: 30.3 },
  { model: 'Gemini Embedding 2', score: 64.4 },
];
const board: Leaderboard = {
  headline:
    'Google reports zero-shot image-to-text Recall@5 in the AstroLLaVA column of its Gemini Embedding 2 paper. The score is the percentage of images whose matching description appears among the first five results.',
  benchmark: 'astrollava-image-and-text-retrieval',
  terms: 'Results from Table 4 on page 10 of arXiv:2605.27295.',
  url: 'https://arxiv.org/abs/2605.27295',
  feed: 'https://arxiv.org/pdf/2605.27295',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'f8844b01afdea7eaeaa0abd3f89f01c3e311cc505f1d83e4cd58e193c8cf76e7', rows);
  },
};
export default board;
