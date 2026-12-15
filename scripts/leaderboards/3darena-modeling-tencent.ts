// Tencent 3DArena-Modeling (internal): appendix benchmark table in the Hy4 model card.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const IMAGE = 'https://huggingface.co/tencent/Hy4/resolve/main/assets/benchmark-appendix.jpg';
const SHA256 = '7ce08997cd3c67a54db99d03bd1405c8079f3ab4b8abeddb342a5679834436c2';

const board: Leaderboard = {
  benchmark: '3darena-modeling-tencent',
  static: 'paper',
  url: 'https://huggingface.co/tencent/Hy4#appendix-benchmark-results',
  feed: `${IMAGE} (transcribed 2026-12-10)`,
  terms: 'Tencent Hy License. https://huggingface.co/tencent/Hy4/blob/main/LICENSE',
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Hy4 preview', score: 23.4, setting: 'highest available reasoning' },
      { model: 'Hy4', score: 37.1, setting: 'highest available reasoning' },
      { model: 'GLM-5.3', score: 23.0, setting: 'highest available reasoning' },
      { model: 'DeepSeek-V4.1-Flash-1017', score: 32.3, setting: 'highest available reasoning' },
      { model: 'Kimi K3.1 Pro', score: 36.1, setting: 'highest available reasoning' },
      { model: 'GPT-6.1 Sol', score: 41.8, setting: 'highest available reasoning' },
      { model: 'Claude Opus 5.5', score: 43.4, setting: 'highest available reasoning' },
    ]);
  },
};

export default board;
