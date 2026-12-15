// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-4-32K (snapshot unspecified)', score: 54.8, metrics: { contextWindow: 32768.0, short: 68.4, long: 43.0 } },
  {
    model: 'GPT-3.5 Turbo (snapshot unspecified)',
    score: 27.0,
    metrics: { contextWindow: 16384.0, short: 39.9, long: 16.2 },
  },
  { model: 'Code Llama 70B', score: 20.3, metrics: { contextWindow: 16384.0, short: 33.9, long: 8.9 }, params: 70.0 },
  { model: 'Llama 2-70B', score: 18.4, metrics: { contextWindow: 4096.0, short: 30.0, long: 8.8 }, params: 70.0 },
  { model: 'Llama 2-13B', score: 12.4, metrics: { contextWindow: 4096.0, short: 21.7, long: 4.6 }, params: 13.0 },
  { model: 'Llama 2-7B', score: 11.9, metrics: { contextWindow: 4096.0, short: 20.8, long: 4.4 }, params: 7.0 },
  { model: 'Gemma 7B', score: 17.9, metrics: { contextWindow: 8192.0, short: 28.9, long: 8.6 }, params: 7.0 },
  { model: 'Qwen1.5-14B', score: 23.2, metrics: { contextWindow: 32768.0, short: 33.7, long: 14.4 }, params: 14.0 },
  { model: 'Qwen1.5-7B', score: 16.5, metrics: { contextWindow: 32768.0, short: 26.5, long: 8.0 }, params: 7.0 },
  { model: 'Qwen1.5-4B', score: 13.4, metrics: { contextWindow: 32768.0, short: 22.8, long: 5.5 }, params: 4.0 },
  { model: 'Mixtral 8x7B', score: 20.4, metrics: { contextWindow: 32768.0, short: 31.5, long: 11.1 }, params: 46.7 },
  {
    model: 'Mistral-7B-Instruct-v0.2',
    score: 18.9,
    metrics: { contextWindow: 32768.0, short: 28.7, long: 10.6 },
    params: 7.0,
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports total accuracy on S3Eval-Standard. Short contexts contain fewer than 4K tokens. Long contexts range from 4K to 40K tokens.',
  parts: {
    short: { name: 'Short context', unit: '%', better: 'higher' },
    long: { name: 'Long context', unit: '%', better: 'higher' },
  },
  stats: { contextWindow: { name: 'Model context length', unit: 'tokens', better: 'higher' } },
  benchmark: 's3eval',
  terms: 'Results from Table 2 (p. 4) of arXiv:2310.15147.',
  url: 'https://arxiv.org/abs/2310.15147',
  feed: 'https://arxiv.org/pdf/2310.15147',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '822de6fa3b39d7dac9aa4476a5f2158e720195994cae0e6a1a42413e5fffe182', rows);
  },
};
export default board;
