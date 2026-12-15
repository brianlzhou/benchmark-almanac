// Tencent PPTCoEditBench: appendix benchmark table in the Hy4-flash model card.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const IMAGE = 'https://huggingface.co/tencent/Hy4-flash/resolve/main/assets/benchmark.png';
const SHA256 = '2aab42905fa871f41086bdbd474a7d850970b5614cd18e7eadb4656606ae113f';

const board: Leaderboard = {
  benchmark: 'ppt-coedit-bench-tencent',
  static: 'paper',
  url: 'https://huggingface.co/tencent/Hy4-flash#appendix-benchmark-results',
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  terms: 'Tencent Hy License. https://huggingface.co/tencent/Hy4-flash/blob/main/LICENSE',
  stats: { costCny: { name: 'Cost per task', unit: 'cny', better: 'lower' } },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Hy4 flash', score: 74.0, setting: 'highest available reasoning', metrics: { costCny: 0.105 } },
      { model: 'Hy4', score: 78.9, setting: 'highest available reasoning', metrics: { costCny: 1.714 } },
      { model: 'Hy4 preview', score: 71.5, setting: 'highest available reasoning', metrics: { costCny: 1.711 } },
      { model: 'DeepSeek-V4.1-Flash-1017', score: 76.8, setting: 'highest available reasoning', metrics: { costCny: 0.459 } },
      { model: 'Qwen3.8-Flash-Next', score: 62.9, setting: 'highest available reasoning', metrics: { costCny: 0.213 } },
      { model: 'GLM-5.3-Flash', score: 67.3, setting: 'highest available reasoning', metrics: { costCny: 0.489 } },
      { model: 'GPT-6 Luna', score: 43.5, setting: 'highest available reasoning', metrics: { costCny: 0.303 } },
    ]);
  },
};

export default board;
