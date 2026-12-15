// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-4', setting: 'Input-output, five-shot', trials: 100, score: 7.3 },
  { model: 'GPT-4', setting: 'Chain of thought, five-shot', trials: 100, score: 4 },
  { model: 'GPT-4', setting: 'Chain of thought, self-consistency over 100 samples', score: 9 },
  { model: 'GPT-4', setting: 'Tree of thoughts, breadth 1, one-shot proposal', score: 45 },
  {
    model: 'GPT-4',
    setting: 'Tree of thoughts, breadth 5, one-shot proposal',
    score: 74,
    cost: 0.74,
    tokens: 5500,
    metrics: { promptTokens: 1400 },
  },
  { model: 'GPT-3.5 Turbo (Mar 2023)', setting: 'Input-output', score: 6 },
  { model: 'GPT-3.5 Turbo (Mar 2023)', setting: 'Chain of thought', score: 3 },
  { model: 'GPT-3.5 Turbo (Mar 2023)', setting: 'Tree of thoughts, three-shot proposal', score: 19 },
  {
    model: 'GPT-4',
    setting: 'Tree of thoughts, GPT-4 generation, GPT-3.5 evaluation',
    models: ['GPT-4', 'GPT-3.5 Turbo (Mar 2023)'],
    score: 64,
  },
  {
    model: 'GPT-3.5 Turbo (Mar 2023)',
    setting: 'Tree of thoughts, GPT-3.5 generation, GPT-4 evaluation',
    models: ['GPT-3.5 Turbo (Mar 2023)', 'GPT-4'],
    score: 31,
  },
];
const board: Leaderboard = {
  headline:
    'Success on the authors’ 100-game test set. The GPT-4 input-output and chain-of-thought baselines average 100 samples per game. Table 7 reports cost and rounded token counts for breadth 5. The mixed results use different generators and evaluators.',
  costPer: 'task',
  stats: { promptTokens: { name: 'Input tokens per game', unit: 'tokens' } },
  aliases: { 'GPT-4': 'gpt-4-mar-2023', 'GPT-3.5 Turbo (Mar 2023)': 'gpt-3-5-turbo-mar-2023' },
  benchmark: 'game-of-24',
  terms: 'Results from Tables 2, 5 and 7 and the additional experiments on page 14 of arXiv:2305.10601.',
  url: 'https://arxiv.org/abs/2305.10601',
  feed: 'https://arxiv.org/pdf/2305.10601',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '79c5237e3f63953a73f2b0d6894327702ee1f7e981450c251bb1b5cb4f8d7b8f', rows);
  },
};
export default board;
