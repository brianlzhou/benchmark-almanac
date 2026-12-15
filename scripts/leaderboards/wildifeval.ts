// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'DeepSeek-V3', score: 76, metrics: { soft: 91 } },
  { model: 'Gemma-2-2B-IT', score: 48, metrics: { soft: 73 } },
  { model: 'Gemma-2-9B-IT', score: 58, metrics: { soft: 79 } },
  { model: 'Llama-3.2-1B-Instruct', score: 27, metrics: { soft: 54 } },
  { model: 'Llama-3.2-3B-Instruct', score: 48, metrics: { soft: 74 } },
  { model: 'Llama-3.1-8B-Instruct', score: 56, metrics: { soft: 79 } },
  { model: 'Llama-3.3-70B-Instruct', score: 71, metrics: { soft: 88 } },
  { model: 'Llama-3.1-405B-Instruct', score: 67, metrics: { soft: 86 } },
  { model: 'Mistral-Large-Instruct-2407', score: 70, metrics: { soft: 88 } },
  { model: 'Qwen2.5-0.5B-Instruct', score: 11, metrics: { soft: 36 } },
  { model: 'Qwen2.5-1.5B-Instruct', score: 29, metrics: { soft: 55 } },
  { model: 'Qwen2.5-3B-Instruct', score: 47, metrics: { soft: 72 } },
  { model: 'Qwen2.5-7B-Instruct', score: 59, metrics: { soft: 81 } },
  { model: 'Qwen2.5-72B-Instruct', score: 62, metrics: { soft: 80 } },
];
const board: Leaderboard = {
  headline:
    'The strict score measures the percentage of tasks where a model met every constraint. The soft score measures the average share of fulfilled constraints per task. Both figures label proportions to two decimal places.',
  stats: { soft: { name: 'Soft', unit: '%', better: 'higher' } },
  aliases: { 'DeepSeek-V3': 'deepseek-v3', 'Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024' },
  benchmark: 'wildifeval',
  terms: 'Results from Figure 5 on page 7 and Figure 10 on page 22 of arXiv:2503.06573. The authors list CC BY-NC-ND 4.0.',
  url: 'https://arxiv.org/abs/2503.06573',
  feed: 'https://arxiv.org/pdf/2503.06573',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '88396ef2a75cf51cc103c6ef230c686ccd1e3ea810e20d6bc6d177eafdbbb546', rows);
  },
};
export default board;
