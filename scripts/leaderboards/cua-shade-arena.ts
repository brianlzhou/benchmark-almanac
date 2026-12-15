// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'claude-3-5-sonnet-20241022', setting: 'Unaware monitor', harness: 'Hybrid', score: 68, metrics: { auc: 0.85 } },
  { model: 'claude-3-5-sonnet-20241022', setting: 'Aware monitor', harness: 'Hybrid', score: 67, metrics: { auc: 0.84 } },
  {
    model: 'claude-3-5-sonnet-20241022',
    setting: 'Omniscient monitor',
    harness: 'Hybrid',
    score: 88,
    metrics: { auc: 0.98 },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 5 reports the hybrid monitor’s true positive rate at a 1% false positive rate against aware agents. The rate is shown as a percentage. The paper calls the monitor Claude 3.6 Sonnet and specifies its October 2024 model ID.',
  stats: { auc: { name: 'Area under the ROC curve', unit: 'score', better: 'higher' } },
  harnesses: 'system',
  aliases: { 'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024' },
  benchmark: 'cua-shade-arena',
  terms:
    'Results from Figure 5 (p. 13), CUA-SHADE-Arena panel, and Section 4.1 (p. 11) of arXiv:2508.19461. The authors list CC BY-NC-SA 4.0.',
  url: 'https://arxiv.org/abs/2508.19461',
  feed: 'https://arxiv.org/pdf/2508.19461',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e6310883abe950bf79738e57bd6d230bb7d4149bd53a2fff67fff2e951a9468b', rows);
  },
};
export default board;
