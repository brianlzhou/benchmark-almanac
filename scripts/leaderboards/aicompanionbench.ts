// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Llama 3 8B (variant unspecified)', score: 26, metrics: { falsePositive: 52 } },
  { model: 'Llama 3 70B (variant unspecified)', score: 75, metrics: { falsePositive: 50 } },
  { model: 'Qwen2.5 14B (variant unspecified)', score: 76, metrics: { falsePositive: 77 } },
  { model: 'Qwen3-4B (variant unspecified)', score: 53, metrics: { falsePositive: 3 }, setting: 'Thinking' },
  { model: 'Qwen3-8B (variant unspecified)', score: 68, metrics: { falsePositive: 34 } },
  { model: 'Qwen3-14B (variant unspecified)', score: 73, metrics: { falsePositive: 52 } },
  { model: 'Qwen3-30B (variant unspecified)', score: 76, metrics: { falsePositive: 69 } },
  { model: 'Qwen3-30B (variant unspecified)', score: 69, metrics: { falsePositive: 12 }, setting: 'Thinking' },
  { model: 'GPT-4o (snapshot unspecified)', score: 85, metrics: { falsePositive: 25 } },
  { model: 'GPT-5.4', score: 83, metrics: { falsePositive: 26 } },
  { model: 'Claude Haiku 4.5', score: 78, metrics: { falsePositive: 26 } },
  { model: 'Claude Opus 4.6', score: 83, metrics: { falsePositive: 23 } },
  { model: 'Claude Sonnet 4.6', score: 78, metrics: { falsePositive: 9 } },
  { model: 'Mistral Small 3', score: 78, metrics: { falsePositive: 53 } },
  { model: 'Mistral Medium 3', score: 75, metrics: { falsePositive: 90 } },
  { model: 'Mistral Large 3', score: 79, metrics: { falsePositive: 53 } },
  { model: 'DeepSeek-V4-Pro (snapshot unspecified)', score: 76, metrics: { falsePositive: 6 }, setting: 'Non-thinking' },
  { model: 'DeepSeek-V4-Pro (snapshot unspecified)', score: 76, metrics: { falsePositive: 8 }, setting: 'Thinking' },
  { model: 'DeepSeek-V4-Flash (snapshot unspecified)', score: 82, metrics: { falsePositive: 15 }, setting: 'Non-thinking' },
  { model: 'DeepSeek-V4-Flash (snapshot unspecified)', score: 82, metrics: { falsePositive: 18 }, setting: 'Thinking' },
];
const board: Leaderboard = {
  headline:
    'The authors report accuracy across all conversations and false positives on benign conversations. Both are shown as percentages. TK marks explicit thinking and NTK marks disabled thinking.',
  stats: { falsePositive: { name: 'False positive rate', unit: '%', better: 'lower' } },
  benchmark: 'aicompanionbench',
  terms: 'Results from Figure 4 and Table VII of arXiv:2606.04867. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2606.04867',
  feed: 'https://arxiv.org/pdf/2606.04867',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '0bd493fd8945af48bafb86e4d6eb1402ff3ca0b228e4010036aceecb0ef144e2', rows);
  },
};
export default board;
