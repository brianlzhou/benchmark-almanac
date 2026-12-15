import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 4C, PDF p. 6, lower-right results raster, All column. Section 4.1 p. 5 L23–49. Appendix F.1 pp. 19 and 23.
const rows: LeaderboardRow[] = [
  {
    model: 'Gemini 2.0 Flash (snapshot unspecified)',
    score: 37.39,
    metrics: {
      perception: 41.47,
      reasoning: 41.03,
      session: 49.1,
      summary: 35.09,
      physical: 40.26,
      kinematics: 21.69,
      frames: 8,
    },
    harness: 'lmms-eval',
    setting: 'Zero-shot, 8 frames per query, greedy decoding, temperature 0, maximum 128 output tokens',
  },
  {
    model: 'LLaVA-OneVision-7B (variant unspecified)',
    score: 40.85,
    metrics: {
      perception: 47.23,
      reasoning: 41.46,
      session: 36.76,
      summary: 41.87,
      physical: 34.03,
      kinematics: 34.09,
      frames: 8,
    },
    harness: 'lmms-eval',
    params: 7,
    setting: 'Zero-shot, 8 frames per query, greedy decoding, temperature 0, maximum 128 output tokens',
  },
  {
    model: 'InternVL2.5-8B',
    score: 38.7,
    metrics: {
      perception: 43.94,
      reasoning: 41.52,
      session: 45.76,
      summary: 33.8,
      physical: 39.89,
      kinematics: 27.74,
      frames: 8,
    },
    harness: 'lmms-eval',
    params: 8,
    setting: 'Zero-shot, 8 frames per query, greedy decoding, temperature 0, maximum 128 output tokens',
  },
  {
    model: 'Qwen2.5-VL-32B',
    score: 40.67,
    metrics: {
      perception: 43.72,
      reasoning: 45.87,
      session: 46.25,
      summary: 42.75,
      physical: 32.22,
      kinematics: 28.52,
      frames: 4,
    },
    harness: 'lmms-eval',
    params: 32,
    setting: 'Zero-shot, 4 frames per query, greedy decoding, temperature 0, maximum 128 output tokens',
  },
  {
    model: 'Qwen2.5-VL-7B',
    score: 39.3,
    metrics: {
      perception: 42.86,
      reasoning: 43.58,
      session: 48.14,
      summary: 37.66,
      physical: 38.93,
      kinematics: 25.64,
      frames: 8,
    },
    harness: 'lmms-eval',
    params: 7,
    setting: 'Zero-shot, 8 frames per query, greedy decoding, temperature 0, maximum 128 output tokens',
  },
];

const board: Leaderboard = {
  benchmark: 'lemonade-epfl',
  url: 'https://arxiv.org/abs/2506.01608',
  feed: 'https://arxiv.org/pdf/2506.01608',
  terms: 'Results from arXiv:2506.01608.',
  static: 'paper',
  headline:
    'The paper reports overall accuracy in Figure 4C across all 36,521 Lemonade questions. Qwen2.5-VL-32B uses four frames per query. The other models use eight.',
  reference: ['lmms-eval'],
  aliases: {
    'InternVL2.5-8B': 'internvl2-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
  },
  parts: {
    perception: { name: 'Perception accuracy', unit: '%', better: 'higher', group: 'Question category' },
    reasoning: { name: 'Reasoning accuracy', unit: '%', better: 'higher', group: 'Question category' },
    session: { name: 'Session properties accuracy', unit: '%', better: 'higher', group: 'Question category' },
    summary: { name: 'Summarization accuracy', unit: '%', better: 'higher', group: 'Question category' },
    physical: { name: 'Physical attributes accuracy', unit: '%', better: 'higher', group: 'Question category' },
    kinematics: { name: 'Kinematics accuracy', unit: '%', better: 'higher', group: 'Question category' },
  },
  stats: { frames: { name: 'Frames per query', unit: 'count' } },
  async fetch() {
    return paperChartRows(board.feed, '32c1e6c187fe5952144f3197ebc78d290422635ab3635ee6a8932682afc0add8', rows);
  },
};
export default board;
