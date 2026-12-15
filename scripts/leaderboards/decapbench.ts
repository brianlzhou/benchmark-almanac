// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Qwen-VL-Chat-7B', score: 19.16 },
  { model: 'mPLUG-Owl2', score: 23.27 },
  { model: 'LLaVA-1.5-7B', score: 24.5 },
  { model: 'LLaVA-1.5-13B', score: 25.55 },
  { model: 'XComposer2.5-7B', score: 29.6 },
  { model: 'Cambrian-34B', score: 35.12 },
  { model: 'LLaVA-1.6-7B', score: 36.21, metrics: { table6: 35.74 } },
  { model: 'MiniCPM-Llama3-V-2.5-8B', score: 36.36 },
  { model: 'LLaVA-1.6-13B', score: 37.98, metrics: { table6: 36.28 } },
  { model: 'ViLA-40B', score: 38.02 },
  { model: 'InternVL-1.5-20B', score: 39.28 },
  { model: 'LLaVA-1.6-34B', score: 40.46 },
  { model: 'LLaVA-Onevision-7B', score: 43.49 },
  { model: 'Gemini-1.5-Pro (snapshot unspecified)', score: 46.34 },
  { model: 'InternVL-2-8B', score: 47.39, metrics: { table7: 45.55 } },
  { model: 'GPT-4V', score: 48.52 },
  { model: 'InternVL-2-26B', score: 49.59 },
  { model: 'GLM-4v-9B', score: 49.85 },
  { model: 'InternVL-2-40B', score: 51.17 },
  { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 52.37 },
  { model: 'GPT-4o (snapshot unspecified)', score: 53.44 },
  { model: 'FeedQuill-7B', score: 55.65, metrics: { change: 12.16 } },
  { model: 'LLaVA-1.5-7B + FeedQuill', score: 34.52, metrics: { change: 10.02 } },
  { model: 'LLaVA-1.5-13B + FeedQuill', score: 37.73, metrics: { change: 12.18 } },
  { model: 'LLaVA-1.6-7B + FeedQuill', score: 52.69, metrics: { change: 16.95 } },
  { model: 'LLaVA-1.6-13B + FeedQuill', score: 53.26, metrics: { change: 16.98 } },
  { model: 'LLaVA-1.5-7B + HA-DPO', score: 22.45 },
  { model: 'LLaVA-1.5-7B + POVID', score: 23.54 },
  { model: 'LLaVA-1.5-7B + CSR', score: 23.7 },
  { model: 'LLaVA-1.5-7B + RLAIF-V', score: 28.21 },
  { model: 'LLaVA-1.5-13B + FeedQuill', setting: 'Same model only', score: 26.32 },
  { model: 'LLaVA-1.5-13B + FeedQuill', setting: 'Other models only', score: 34.84 },
  { model: 'LLaVA-1.5-7B + FeedQuill', setting: 'cp only', score: 25.21 },
  { model: 'LLaVA-1.5-7B + FeedQuill', setting: 'cr only', score: 10.03 },
  { model: 'LLaVA-1.5-13B + FeedQuill', setting: 'cp only', score: 26.23 },
  { model: 'LLaVA-1.5-13B + FeedQuill', setting: 'cr only', score: 15.11 },
];
const board: Leaderboard = {
  headline:
    'Table 11 reports DCScore for 22 vision-language systems. Tables 3 to 6 vary preference data, reward scores and training. Three baseline results differ across tables. Separate statistics preserve those values and the changes reported in Table 6.',
  stats: {
    table6: { name: 'Baseline in Table 6', unit: 'score', better: 'higher' },
    table7: { name: 'Baseline in Table 7', unit: 'score', better: 'higher' },
    change: { name: 'Change in Table 6', unit: 'score', better: 'higher' },
  },
  benchmark: 'decapbench',
  terms:
    'Results from Tables 3 to 7 on pages 8 to 9 and Table 11 on page 20 of arXiv:2503.07906. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2503.07906',
  feed: 'https://arxiv.org/pdf/2503.07906',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '110a4949966ed45cf5b0b4259bda48f73cc860a41a2d6778e7d6617113f4b5a6', rows);
  },
};
export default board;
