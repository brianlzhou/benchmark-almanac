// Tencent reports all four satisfaction ratings, times and costs in Figure 3 of the Hy4 flash model card.
// The footnote specifies high reasoning effort for the three external models.
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'workbuddy-user-blind-evaluation-tencent',
  url: 'https://huggingface.co/tencent/Hy4-flash#user-blind-evaluation',
  feed: 'https://huggingface.co/tencent/Hy4-flash/resolve/main/assets/blind-evaluation-zh.png',
  static: 'paper',
  terms: 'Tencent Hy License. https://huggingface.co/tencent/Hy4-flash/blob/main/LICENSE',
  stats: {
    costCny: { name: 'Cost per task', unit: 'cny', better: 'lower' },
    medianMinutes: { name: 'Median end-to-end duration', unit: 'minutes', better: 'lower' },
  },
  async fetch() {
    return chartRows(board.feed, '08a93c13ddc6c8b14a9caf3d877db8853705b8f400af4704f798761e7e96c72e', [
      { model: 'DeepSeek-V4.1-Flash-1017', score: 3.09, setting: 'high', metrics: { costCny: 1.20, medianMinutes: 10.3 } },
      { model: 'Hy4 flash', score: 2.79, metrics: { costCny: 0.26, medianMinutes: 6.7 } },
      { model: 'Claude Haiku 5.5', score: 2.81, setting: 'high', metrics: { costCny: 4.73, medianMinutes: 6.8 } },
      { model: 'GLM-5.3-Flash', score: 2.53, setting: 'high', metrics: { costCny: 0.81, medianMinutes: 7.6 } },
    ]);
  },
};

export default board;
