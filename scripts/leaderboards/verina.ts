// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-4o-mini-2024-07-18',
    score: 0.5,
    metrics: {
      code: 28.6,
      soundAndCompleteSpecification: 22.4,
      proof: 0.6,
      codeAndSpecification: 15.5,
      inputPrice: 0.15,
      outputPrice: 0.6,
      experiments: 10.94,
    },
    setting: '2-shot',
  },
  {
    model: 'gpt-4o-2024-08-06',
    score: 1.1,
    metrics: {
      code: 45.7,
      soundAndCompleteSpecification: 36.5,
      proof: 1.2,
      codeAndSpecification: 29.9,
      inputPrice: 2.5,
      outputPrice: 10.0,
      experiments: 153.01,
    },
    setting: '2-shot',
  },
  {
    model: 'o4-mini-2025-04-16',
    score: 3.2,
    metrics: {
      code: 61.4,
      soundAndCompleteSpecification: 51,
      proof: 3.6,
      codeAndSpecification: 32.6,
      inputPrice: 1.1,
      outputPrice: 4.4,
      experiments: 894.38,
    },
    setting: '2-shot',
  },
  {
    model: 'o3-2025-04-16',
    score: 3.2,
    metrics: {
      code: 72.6,
      soundAndCompleteSpecification: 52.3,
      proof: 4.9,
      codeAndSpecification: 41.2,
      inputPrice: 2.0,
      outputPrice: 8.0,
      experiments: 121.7,
    },
    setting: '2-shot',
  },
  {
    model: 'gpt-4.1-2025-04-14',
    score: 2.7,
    metrics: {
      code: 56.4,
      soundAndCompleteSpecification: 42.6,
      proof: 2.7,
      codeAndSpecification: 29.4,
      inputPrice: 2.0,
      outputPrice: 8.0,
      experiments: 453.72,
    },
    setting: '2-shot',
  },
  {
    model: 'claude-3-7-sonnet-20250219',
    score: 1.6,
    metrics: {
      code: 44.2,
      soundAndCompleteSpecification: 45.6,
      proof: 1.9,
      codeAndSpecification: 23,
      inputPrice: 3.0,
      outputPrice: 15.0,
      experiments: 777.6,
    },
    setting: '2-shot',
  },
  {
    model: 'claude-opus-4-20250514',
    score: 0,
    metrics: {
      code: 66.7,
      soundAndCompleteSpecification: 47.6,
      proof: 0,
      codeAndSpecification: 33.7,
      inputPrice: 15.0,
      outputPrice: 75.0,
      experiments: 1197.39,
    },
    setting: '2-shot',
  },
  {
    model: 'DeepSeek-V3-0324',
    score: 0.5,
    metrics: {
      code: 36,
      soundAndCompleteSpecification: 34.7,
      proof: 0.7,
      codeAndSpecification: 18.7,
      inputPrice: 1.25,
      outputPrice: 1.25,
      experiments: 51.15,
    },
    setting: '2-shot',
  },
  {
    model: 'Qwen3-235B-A22B-FP8',
    score: 0,
    metrics: { code: 20, soundAndCompleteSpecification: 15.9, proof: 0, codeAndSpecification: 9.1 },
    setting: '2-shot',
  },
  {
    model: 'gemini-2.5-flash-preview-04-17',
    score: 2.1,
    metrics: {
      code: 36.5,
      soundAndCompleteSpecification: 45,
      proof: 2.4,
      codeAndSpecification: 26.7,
      inputPrice: 0.15,
      outputPrice: 0.6,
      experiments: 295.2,
    },
    setting: '2-shot',
  },
];
const board: Leaderboard = {
  headline:
    'Figure 6 gives end-to-end pass@1 for generating correct code, specifications and proofs. Figure 5 covers each task individually. Table 3 gives prices and total experiment spending.',
  parts: {
    code: { name: 'Code', unit: '%', better: 'higher' },
    soundAndCompleteSpecification: { name: 'Sound and complete specification', unit: '%', better: 'higher' },
    proof: { name: 'Proof', unit: '%', better: 'higher' },
    codeAndSpecification: { name: 'Code and specification', unit: '%', better: 'higher' },
  },
  stats: {
    experiments: {
      name: 'Total experiment cost',
      unit: 'usd',
      note: 'Includes additional iterative proof refinement for GPT-4.1, o4-mini, Claude Sonnet 3.7 and Gemini 2.5 Flash.',
    },
    inputPrice: { name: 'Input token price', unit: 'usd-per-mtok', better: 'lower' },
    outputPrice: { name: 'Output token price', unit: 'usd-per-mtok', better: 'lower' },
  },
  benchmark: 'verina',
  terms: 'Results from Figures 5 and 6 and Table 3 of arXiv:2505.23135. The authors list CC BY-SA 4.0.',
  url: 'https://arxiv.org/abs/2505.23135',
  feed: 'https://arxiv.org/pdf/2505.23135',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '3e9a1a659dca8de9da61addc63ced3e9057fc578620f9cf450528887f9f5a78d', rows);
  },
};
export default board;
