// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'o3-mini', score: 33.58, metrics: { lean: 48.38, drop: 30.58 }, setting: 'Medium reasoning' },
  { model: 'Claude Sonnet 3.7', score: 17.73, metrics: { lean: 17.73, drop: 0.0 }, setting: 'Thinking · 6,000 tokens' },
  { model: 'DeepSeek R1', score: 15.85, metrics: { lean: 17.67, drop: 10.3 } },
  { model: 'DeepSeek-V3-0324', score: 15.72, metrics: { lean: 16.23, drop: 3.11 } },
  { model: 'Claude Sonnet 3.7', score: 14.85, metrics: { lean: 15.85, drop: 6.31 }, setting: 'Without thinking' },
  { model: 'GPT-4o', score: 9.6, metrics: { lean: 18.94, drop: 49.31 } },
  { model: 'Doubao 1.5 Pro', score: 6.58, metrics: { lean: 9.7, drop: 32.21 } },
];
const board: Leaderboard = {
  headline:
    'The original APE-Bench I evaluation reports semantic pass@16 after compilation. Each model produces 20 candidate patches per task. The authors report Lean compilation separately and the relative semantic drop.',
  aliases: { 'DeepSeek R1': 'deepseek-r1' },
  stats: {
    lean: { name: 'Lean compile pass@16', unit: '%', better: 'higher' },
    drop: { name: 'Semantic drop', unit: '%', better: 'lower' },
  },
  benchmark: 'ape-bench-i',
  terms: 'Results from Table 2 on page 12 of version 1 of arXiv:2504.19110v1.',
  url: 'https://arxiv.org/abs/2504.19110v1',
  feed: 'https://arxiv.org/pdf/2504.19110v1',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '1339505527d029d9c33e70a4fa5b1e477b046f64c003014568d9ce6e6e900db0', rows);
  },
};
export default board;
