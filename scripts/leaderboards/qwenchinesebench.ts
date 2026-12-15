// QwenChineseBench: Chinese real-world knowledge benchmark chart from the Qwen3.6-Max-Preview blog post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://qwen.ai/blog?id=qwen3.6-max-preview';
const IMAGE = 'https://qianwen-res.oss-accelerate.aliyuncs.com/Qwen3.6/Figures/qwen3.6_max_preview_score.png';
const SHA256 = 'e01c316dd7a53af03cfe7f537cae02e2827f430aa933476612578a5299ab0f75';

const board: Leaderboard = {
  benchmark: 'qwenchinesebench',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (QwenChineseBench panel, transcribed 2026-12-10)`,
  terms: 'Public Qwen release announcement chart. Benchmark Almanac credits the Qwen Team and links the source.',
  aliases: {
    'Qwen 3.6 Max (preview)': 'qwen-3-6-max-preview',
    'Claude 4.5 Opus': 'claude-opus-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Qwen 3.6 Max (preview)', score: 84.0 },
      { model: 'GLM 5.1', score: 81.2 },
      { model: 'Qwen 3.5 plus', score: 78.8 },
      { model: 'Qwen 3.6 plus', score: 78.7 },
      { model: 'Claude 4.5 Opus', score: 69.0 },
    ]);
  },
};

export default board;
