// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Sonnet 4', score: 1.97, metrics: { audience: 2.25, style: 2.08, content: 2.1 } },
  { model: 'Aya Expanse 8B', score: 1.09, metrics: { audience: 1.55, style: 1.41, content: 1.21 } },
  { model: 'DeepSeek-V3.1', score: 1.72, metrics: { audience: 2.05, style: 1.98, content: 1.77 } },
  { model: 'GPT-5', score: 2.1, metrics: { audience: 2.38, style: 2.23, content: 2.23 } },
  { model: 'gpt-oss-120b', score: 1.6, metrics: { audience: 1.94, style: 1.83, content: 1.72 } },
  { model: 'Llama 4 (variant unspecified)', score: 1.47, metrics: { audience: 1.81, style: 1.72, content: 1.59 } },
  { model: 'Mistral Medium 3.1', score: 1.84, metrics: { audience: 2.19, style: 2.04, content: 1.92 } },
];
const board: Leaderboard = {
  headline:
    'Human annotators rate translation quality from 0 to 3. Table 2 reports the mean overall rating and separate ratings for audience, style and content.',
  stats: {
    audience: { name: 'Audience', unit: 'score', better: 'higher' },
    style: { name: 'Style', unit: 'score', better: 'higher' },
    content: { name: 'Content', unit: 'score', better: 'higher' },
  },
  benchmark: 'be-my-cheese',
  terms: 'Results from Table 2 of arXiv:2602.04729.',
  url: 'https://arxiv.org/abs/2602.04729',
  feed: 'https://arxiv.org/pdf/2602.04729',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '9d087c91c4fb2f0dad15182cc08e2885343ae34ad54df120cd78adc3066403ed', rows);
  },
};
export default board;
