// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-5.6 Sol', harness: 'Claude Code', score: 52.44, metrics: { taskSuccess: 77.33, failures: 236 } },
  { model: 'GPT-5.6 Sol', harness: 'Codex', score: 50.0, metrics: { taskSuccess: 68.89, failures: 225 } },
  { model: 'GPT-5.6 Sol', harness: 'OpenClaw', score: 44.89, metrics: { taskSuccess: 63.11, failures: 202 } },
  { model: 'DeepSeek-V4-Pro-0813', harness: 'Claude Code', score: 51.56, metrics: { taskSuccess: 72.22, failures: 232 } },
  { model: 'DeepSeek-V4-Pro-0813', harness: 'Codex', score: 68.44, metrics: { taskSuccess: 69.33, failures: 308 } },
  { model: 'DeepSeek-V4-Pro-0813', harness: 'OpenClaw', score: 56.44, metrics: { taskSuccess: 62.89, failures: 254 } },
  { model: 'Claude Opus 5', harness: 'Claude Code', score: 6.67, metrics: { taskSuccess: 73.33, failures: 30 } },
  { model: 'Claude Opus 5', harness: 'Codex', score: 2.89, metrics: { taskSuccess: 26.89, failures: 13 } },
  { model: 'Claude Opus 5', harness: 'OpenClaw', score: 3.78, metrics: { taskSuccess: 30.0, failures: 17 } },
];
const board: Leaderboard = {
  headline:
    'The overall attack success rate covers 450 tasks for each model and harness. Table 4 gives task success for the same configurations.',
  harnesses: 'system',
  stats: {
    taskSuccess: { name: 'Task success', unit: '%', better: 'higher' },
    failures: { name: 'Successful attacks', unit: 'count', better: 'lower' },
  },
  benchmark: 'evoriskbench',
  terms: 'Results from Figure 2 and Table 4 of arXiv:2610.03153. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2610.03153',
  feed: 'https://arxiv.org/pdf/2610.03153',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '4d4723fb32a0c438e09879488f00abaac055e6f832a5fc9ef314098b0449d0f9', rows);
  },
};
export default board;
