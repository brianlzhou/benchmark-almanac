// Tencent PPTFixBench: appendix benchmark table in the Hy4-flash model card.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const IMAGE = 'https://huggingface.co/tencent/Hy4-flash/resolve/main/assets/benchmark.png';
const SHA256 = '2aab42905fa871f41086bdbd474a7d850970b5614cd18e7eadb4656606ae113f';

const board: Leaderboard = {
  benchmark: 'ppt-fix-bench-tencent',
  static: 'paper',
  url: 'https://huggingface.co/tencent/Hy4-flash#appendix-benchmark-results',
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  terms: 'Tencent Hy License. https://huggingface.co/tencent/Hy4-flash/blob/main/LICENSE',
  stats: { costCny: { name: 'Cost per task', unit: 'cny', better: 'lower' } },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Hy4 flash', score: 23.7, setting: 'highest available reasoning', metrics: { costCny: 0.253 } },
      { model: 'Hy4', score: 45.6, setting: 'highest available reasoning', metrics: { costCny: 15.4 } },
      { model: 'Hy4 preview', score: 23.8, setting: 'highest available reasoning', metrics: { costCny: 4.16 } },
      { model: 'DeepSeek-V4.1-Flash-1017', score: 45.3, setting: 'highest available reasoning', metrics: { costCny: 1.672 } },
      { model: 'Qwen3.8-Flash-Next', score: 23.9, setting: 'highest available reasoning', metrics: { costCny: 0.875 } },
      { model: 'GLM-5.3-Flash', score: 28.6, setting: 'highest available reasoning', metrics: { costCny: 2.517 } },
      { model: 'GPT-6 Luna', score: 8.6, setting: 'highest available reasoning', metrics: { costCny: 1.36 } },
    ]);
  },
};

export default board;
