// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen3-Coder-480B-A35B-Instruct-FP8',
    models: ['Qwen3-Coder-480B-A35B-Instruct-FP8', 'gpt-oss-120b'],
    harness: 'AccelOpt',
    setting: 'Trainium 1, FP8 executor, medium reasoning, B = 6, N = 12, K = 2, T = 16, TopK = 8, ExpN = 16',
    score: 60.6,
    cost: 223.23,
    metrics: { speedup: 1.23 },
  },
  {
    model: 'Claude Sonnet 4',
    setting: 'Trainium 1, thinking, repeated sampling',
    score: 60.2,
    cost: 5806.83,
    metrics: { speedup: 1.222 },
  },
  {
    model: 'Qwen3-Coder-480B-A35B-Instruct-FP8',
    models: ['Qwen3-Coder-480B-A35B-Instruct-FP8', 'gpt-oss-120b'],
    harness: 'AccelOpt',
    setting: 'Trainium 2, FP8 executor, medium reasoning, B = 6, N = 12, K = 2, T = 16, TopK = 8, ExpN = 16',
    score: 58.9,
  },
  { model: 'Claude Sonnet 4', setting: 'Trainium 2, thinking, repeated sampling', score: 57.3 },
];
const board: Leaderboard = {
  headline:
    'Figure 6 gives average throughput as a percentage of peak on 14 kernels. The two hardware settings use the same workloads. Section 4.5 reports total token costs and geometric mean speedups for Trainium 1.',
  harnesses: 'system',
  costPer: 'run',
  stats: { speedup: { name: 'Geometric mean speedup', unit: 'speedup', better: 'higher' } },
  benchmark: 'nkibench',
  terms:
    'Results from Figure 6 (page 6), Table 1, Sections 4.1 and 4.5 and Appendix A.2 of arXiv:2511.15915. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2511.15915',
  feed: 'https://arxiv.org/pdf/2511.15915',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '979cce954480722705e35743e9af3d5f05ae0b340be21a502e65a4147673cf86', rows);
  },
};
export default board;
