import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticleRows } from '../lib/boards/checked-arxiv-article.ts';

export function publishedRows(): LeaderboardRow[] {
  return [
    // Table 1, Overall. Table S3 confirms both language denominators. Table S11 identifies the checkpoints.
    { model: 'GPT-5.6-sol', setting: 'Image only', score: 74.59, metrics: { chinese: 80.67, english: 72.07, qa: 43.81, math: 84.69, science: 85.34, humanities: 74.62, applied: 77.83, vision: 78.59 } },
    { model: 'GPT-6-sol', setting: 'Image only', score: 72.91, metrics: { chinese: 79.52, english: 70.16, qa: 41.93, math: 81.12, science: 78.44, humanities: 75.97, applied: 76.94, vision: 78.46 } },
    { model: 'Claude-Sonnet-5', setting: 'Image only', score: 66.76, metrics: { chinese: 75.38, english: 63.18, qa: 22.6, math: 74.58, science: 72.6, humanities: 67.78, applied: 73.54, vision: 81.45 } },
    { model: 'Gemini-3.8-Flash', setting: 'Image only', score: 87.46, metrics: { chinese: 90.38, english: 86.25, qa: 73.23, math: 91.88, science: 88.44, humanities: 90.64, applied: 87.87, vision: 92.08 } },
    { model: 'DeepSeek-V4.1-Flash', setting: 'Image only', score: 79.1, metrics: { chinese: 82.4, english: 77.73, qa: 62.28, math: 82.47, science: 84.78, humanities: 85.23, applied: 83.9, vision: 70.39 } },
    { model: 'GLM-5.3-Flash', setting: 'Image only', score: 52.75, metrics: { chinese: 54.24, english: 52.13, qa: 48.85, math: 54.95, science: 55.31, humanities: 56.9, applied: 54.82, vision: 43.29 } },
    { model: 'Qwen3-VL-8B', setting: 'Image only', score: 47.93, metrics: { chinese: 62.94, english: 41.69, qa: 19.92, math: 40.95, science: 48.2, humanities: 51.05, applied: 47.02, vision: 81.04 } },
    { model: 'Qwen3.5-9B', setting: 'Image only', score: 62.97, metrics: { chinese: 73.02, english: 58.8, qa: 38.87, math: 56.65, science: 61.79, humanities: 68.01, applied: 62.77, vision: 89.22 } },
    { model: 'InternVL3.5-8B', setting: 'Image only', score: 50.18, metrics: { chinese: 53.98, english: 48.6, qa: 18.08, math: 46.06, science: 52.23, humanities: 54.33, applied: 50.96, vision: 78.16 } },
    { model: 'LLaVA-OneVision-1.5-8B', setting: 'Image only', score: 28.41, metrics: { chinese: 31.81, english: 27.0, qa: 7.77, math: 18.11, science: 23.19, humanities: 28.28, applied: 25.24, vision: 70.67 } },
    { model: 'MiniCPM-V-2.6', setting: 'Image only', score: 28.05, metrics: { chinese: 38.49, english: 23.72, qa: 10.36, math: 18.73, science: 20.95, humanities: 27.45, applied: 25.4, vision: 67.38 } },
    { model: 'Qwen3-VL-4B-Instruct', setting: 'Image only', score: 38.29, metrics: { chinese: 43.23, english: 36.24, qa: 14.27, math: 34.08, science: 35.95, humanities: 37.67, applied: 34.08, vision: 78.24 } },
    // Table S6, With text. The Image rows repeat Table 1.
    { model: 'GPT-6-sol', setting: 'Image with question text', score: 89.04, metrics: { qa: 70.79, math: 94.39, science: 92.67, humanities: 92.12, applied: 90.73, vision: 91.73 } },
    { model: 'InternVL3.5-8B', setting: 'Image with question text', score: 65.65, metrics: { qa: 24.03, math: 69.69, science: 71.59, humanities: 72.98, applied: 68.11, vision: 84.56 } },
    { model: 'Qwen3-VL-8B', setting: 'Image with question text', score: 69.97, metrics: { qa: 31.65, math: 79.69, science: 78.11, humanities: 74.65, applied: 69.77, vision: 86.85 } },
  ];
}

const board: Leaderboard = {
  benchmark: 'raster-200k',
  url: 'https://arxiv.org/abs/2612.38821v1',
  feed: 'https://arxiv.org/html/2612.38821v1',
  terms: 'Li et al. publish the scores on arXiv. The reader checks Tables 1, S3, S6 and S11 in the public paper.',
  static: 'paper',
  headline: 'Overall accuracy on all 67,028 eligible single-question pages. The three text-assisted runs also supply the question text.',
  aliasesOnly: true,
  parts: {
    chinese: { name: 'Chinese', group: 'Language' },
    english: { name: 'English', group: 'Language' },
    qa: { name: 'General question answering', group: 'Capability' },
    math: { name: 'Mathematics', group: 'Capability' },
    science: { name: 'Natural science', group: 'Capability' },
    humanities: { name: 'Humanities and social sciences', group: 'Capability' },
    applied: { name: 'Professional and applied', group: 'Capability' },
    vision: { name: 'General visual understanding', group: 'Capability' },
  },
  aliases: {
    'Claude-Sonnet-5': 'claude-sonnet-5',
    'DeepSeek-V4.1-Flash': 'deepseek-v4-1-flash',
    'GLM-5.3-Flash': 'glm-5-3-flash',
    'GPT-5.6-sol': 'gpt-5-6-sol',
    'GPT-6-sol': 'gpt-6-sol',
    'Gemini-3.8-Flash': 'gemini-3-8-flash',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'MiniCPM-V-2.6': 'minicpm-v-2-6',
    'Qwen3-VL-4B-Instruct': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3.5-9B': 'qwen3-5-9b',
  },
  async fetch() {
    return checkedArticleRows(board.feed, '6adc4d47a3f66f2778c95cd79067368d5f6ef98dd66c9fd13dfb091e85886222', publishedRows());
  },
};

export default board;
