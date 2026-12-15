// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'CodeQwen-1.5-7B', score: 1.1, setting: 'Zero-shot', metrics: { failure: 97.4, completeness: 79.1 } },
  { model: 'CodeQwen-1.5-7B', score: 3.9, setting: 'Few-shot', metrics: { failure: 85.6, completeness: 74.1 } },
  { model: 'DeepSeek-R1-Distill-Qwen-32B', score: 3.0, setting: 'Zero-shot', metrics: { failure: 94.1, completeness: 98.2 } },
  { model: 'DeepSeek-R1-Distill-Qwen-32B', score: 5.9, setting: 'Few-shot', metrics: { failure: 86.8, completeness: 92.6 } },
  { model: 'Qwen2.5-32B', score: 0.8, setting: 'Zero-shot', metrics: { failure: 96.6, completeness: 99.5 } },
  { model: 'Qwen2.5-32B', score: 6.2, setting: 'Few-shot', metrics: { failure: 84.3, completeness: 91.9 } },
  { model: 'Qwen2.5-Coder-32B', score: 7.6, setting: 'Zero-shot', metrics: { failure: 77.1, completeness: 83.3 } },
  { model: 'Qwen2.5-Coder-32B', score: 11.4, setting: 'Few-shot', metrics: { failure: 66.8, completeness: 82.1 } },
  { model: 'Qwen2.5-Coder-32B', score: 9.2, setting: 'Chain of thought', metrics: { failure: 69.4, completeness: 86.8 } },
  { model: 'Qwen2.5-Coder-32B', score: 12.0, setting: 'Least to most', metrics: { failure: 68.2, completeness: 89.1 } },
  { model: 'DeepSeek-Coder-33B-Instruct', score: 2.7, setting: 'Zero-shot', metrics: { failure: 88.8, completeness: 77.0 } },
  { model: 'DeepSeek-Coder-33B-Instruct', score: 6.9, setting: 'Few-shot', metrics: { failure: 78.4, completeness: 78.4 } },
  {
    model: 'DeepSeek-Coder-33B-Instruct',
    score: 7.9,
    setting: 'Chain of thought',
    metrics: { failure: 76.4, completeness: 77.1 },
  },
  {
    model: 'DeepSeek-Coder-33B-Instruct',
    score: 8.9,
    setting: 'Least to most',
    metrics: { failure: 70.4, completeness: 81.6 },
  },
  {
    model: 'CodeLlama-34B (variant unspecified)',
    score: 0.1,
    setting: 'Zero-shot',
    metrics: { failure: 99.6, completeness: 100.0 },
  },
  {
    model: 'CodeLlama-34B (variant unspecified)',
    score: 5.3,
    setting: 'Few-shot',
    metrics: { failure: 82.7, completeness: 60.3 },
  },
  {
    model: 'Llama-3-70B (variant unspecified)',
    score: 5.7,
    setting: 'Zero-shot',
    metrics: { failure: 83.4, completeness: 88.9 },
  },
  {
    model: 'Llama-3-70B (variant unspecified)',
    score: 10.1,
    setting: 'Few-shot',
    metrics: { failure: 67.9, completeness: 84.1 },
  },
  {
    model: 'DeepSeek-R1-Distill-Llama-70B',
    score: 0.4,
    setting: 'Zero-shot',
    metrics: { failure: 97.7, completeness: 99.46 },
  },
  { model: 'DeepSeek-R1-Distill-Llama-70B', score: 4.0, setting: 'Few-shot', metrics: { failure: 82.7, completeness: 98.7 } },
  { model: 'Qwen2.5-72B', score: 3.0, setting: 'Zero-shot', metrics: { failure: 87.8, completeness: 94.1 } },
  { model: 'Qwen2.5-72B', score: 5.5, setting: 'Few-shot', metrics: { failure: 83.7, completeness: 93.9 } },
  { model: 'DeepSeek-V3', score: 8.4, setting: 'Zero-shot', metrics: { failure: 65.2, completeness: 89.6 } },
  { model: 'DeepSeek-V3', score: 15.5, setting: 'Few-shot', metrics: { failure: 56.2, completeness: 85.2 } },
  { model: 'DeepSeek-V3', score: 16.2, setting: 'Chain of thought', metrics: { failure: 55.9, completeness: 85.3 } },
  { model: 'DeepSeek-V3', score: 16.6, setting: 'Least to most', metrics: { failure: 56.8, completeness: 89.6 } },
  {
    model: 'GPT-3.5 (snapshot unspecified)',
    score: 6.9,
    setting: 'Zero-shot',
    metrics: { failure: 75.8, completeness: 62.3 },
  },
  {
    model: 'GPT-3.5 (snapshot unspecified)',
    score: 12.6,
    setting: 'Few-shot',
    metrics: { failure: 59.8, completeness: 59.0 },
  },
  { model: 'o3-mini', score: 10.0, setting: 'Zero-shot', metrics: { failure: 66.2, completeness: 83.5 } },
  { model: 'o3-mini', score: 8.6, setting: 'Low reasoning', metrics: { failure: 70.7, completeness: 94.1 } },
  { model: 'o3-mini', score: 10.6, setting: 'High reasoning', metrics: { failure: 65.6, completeness: 97.2 } },
  { model: 'o3-mini', score: 11.7, setting: 'Few-shot', metrics: { failure: 59.7, completeness: 88.7 } },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 11.2,
    setting: 'Zero-shot',
    metrics: { failure: 56.4, completeness: 80.4 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 13.4,
    setting: 'Few-shot',
    metrics: { failure: 56.4, completeness: 77.6 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 13.4,
    setting: 'Chain of thought',
    metrics: { failure: 61.5, completeness: 81.2 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 15.0,
    setting: 'Least to most',
    metrics: { failure: 57.7, completeness: 86.4 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 10.5,
    setting: 'Zero-shot',
    metrics: { failure: 64.5, completeness: 91.2 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 14.7,
    setting: 'Few-shot',
    metrics: { failure: 53.1, completeness: 82.6 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 14.2,
    setting: 'Chain of thought',
    metrics: { failure: 59.1, completeness: 83.6 },
  },
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 15.4,
    setting: 'Least to most',
    metrics: { failure: 51.1, completeness: 86.4 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 1 reports the percentage of successful specifications under four prompting strategies and additional reasoning settings for o3-mini. The paper reports failure rate and completeness separately.',
  stats: {
    failure: { name: 'Failure', unit: '%', better: 'lower' },
    completeness: { name: 'Completeness', unit: '%', better: 'higher' },
  },
  aliases: { 'DeepSeek-V3': 'deepseek-v3' },
  benchmark: 'formalbench',
  terms: 'Results from Table 1 on page 5 of arXiv:2503.04779. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2503.04779',
  feed: 'https://arxiv.org/pdf/2503.04779',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'dfb6911e6098d9a050cd443980ec02efa942bf00efe38964d2d2e1a23bbb4d38', rows);
  },
};
export default board;
