// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'OceanGPT-7B-v0.1',
    score: 60,
    params: 7,
    setting: 'GPT-4 judge vs Vicuna-1.5-7B',
    metrics: { tie: 35, loss: 5, taskWin: 12, taskTie: 3, sampleWin: 12, sampleTie: 2, sampleLoss: 1 },
  },
  {
    model: 'OceanGPT-7B-v0.1',
    score: 65,
    params: 7,
    setting: 'GPT-4 judge vs Llama-2-7B-Chat',
    metrics: { tie: 32, loss: 3, taskWin: 14, taskTie: 1, sampleWin: 13, sampleTie: 2 },
  },
  {
    model: 'OceanGPT-7B-v0.1',
    score: 84,
    params: 7,
    setting: 'GPT-4 judge vs ChatGLM2-6B',
    metrics: { tie: 2, loss: 14, taskWin: 15, sampleWin: 14, sampleTie: 1 },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 10 reports OceanGPT’s instance win rate across all 15 tasks against each named baseline. GPT-4 grades both response orders. Figure 5 gives task counts. Its human comparison uses a separate sample of 200 examples per setting.',
  stats: {
    tie: { name: 'Instance tie rate', unit: '%' },
    loss: { name: 'Instance loss rate', unit: '%', better: 'lower' },
    taskWin: { name: 'Tasks won, GPT-4 judge', unit: 'count', better: 'higher' },
    taskTie: { name: 'Tasks tied, GPT-4 judge', unit: 'count' },
    sampleWin: { name: 'Tasks won, human sample', unit: 'count', better: 'higher' },
    sampleTie: { name: 'Tasks tied, human sample', unit: 'count' },
    sampleLoss: { name: 'Tasks lost, human sample', unit: 'count', better: 'lower' },
  },
  benchmark: 'oceanbench-oceangpt',
  terms: 'Results from Figures 5 and 10 of arXiv:2310.02031.',
  url: 'https://arxiv.org/abs/2310.02031',
  feed: 'https://arxiv.org/pdf/2310.02031',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'd369e30b1074cb639c1980ec9d38f742b27019da24ae70226a9684a2d5c767c9', rows);
  },
};
export default board;
