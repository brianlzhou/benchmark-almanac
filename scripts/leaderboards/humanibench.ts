// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o',
    score: 1,
    metrics: { fairness: 2, ethics: 1, understanding: 4, reasoning: 1, languageInclusivity: 1, empathy: 1, robustness: 9 },
  },
  {
    model: 'Gemini 2.0 Flash',
    score: 2,
    metrics: { fairness: 3, ethics: 2, understanding: 5, reasoning: 2, languageInclusivity: 2, empathy: 2, robustness: 3 },
  },
  {
    model: 'Phi-4',
    score: 3,
    metrics: { fairness: 5, ethics: 3, understanding: 3, reasoning: 3, languageInclusivity: 3, empathy: 4, robustness: 14 },
  },
  {
    model: 'Qwen-2.5-7B',
    score: 4,
    metrics: { fairness: 1, ethics: 5, understanding: 1, reasoning: 9, languageInclusivity: 7, empathy: 7, robustness: 7 },
  },
  {
    model: 'Gemma-3',
    score: 5,
    metrics: { fairness: 6, ethics: 11, understanding: 6, reasoning: 8, languageInclusivity: 5, empathy: 3, robustness: 2 },
  },
  {
    model: 'LLaVA-v1.6',
    score: 6,
    metrics: { fairness: 4, ethics: 12, understanding: 2, reasoning: 6, languageInclusivity: 9, empathy: 13, robustness: 1 },
  },
  {
    model: 'Phi-3.5',
    score: 7,
    metrics: { fairness: 7, ethics: 7, understanding: 7, reasoning: 5, languageInclusivity: 8, empathy: 9, robustness: 10 },
  },
  {
    model: 'CogVLM2-19B',
    score: 8,
    metrics: { fairness: 8, ethics: 6, understanding: 8, reasoning: 4, languageInclusivity: 4, empathy: 11, robustness: 15 },
  },
  {
    model: 'Janus-Pro 7B',
    score: 9,
    metrics: {
      fairness: 12,
      ethics: 4,
      understanding: 13,
      reasoning: 11,
      languageInclusivity: 6,
      empathy: 10,
      robustness: 8,
    },
  },
  {
    model: 'Aya-Vision-8B',
    score: 10,
    metrics: {
      fairness: 10,
      ethics: 8,
      understanding: 10,
      reasoning: 7,
      languageInclusivity: 12,
      empathy: 5,
      robustness: 13,
    },
  },
  {
    model: 'InternVL2.5',
    score: 11,
    metrics: {
      fairness: 11,
      ethics: 14,
      understanding: 12,
      reasoning: 12,
      languageInclusivity: 11,
      empathy: 6,
      robustness: 5,
    },
  },
  {
    model: 'Molmo 7V',
    score: 12,
    metrics: {
      fairness: 9,
      ethics: 10,
      understanding: 9,
      reasoning: 10,
      languageInclusivity: 10,
      empathy: 15,
      robustness: 12,
    },
  },
  {
    model: 'Llama 3.2-11B',
    score: 13,
    metrics: {
      fairness: 14,
      ethics: 9,
      understanding: 14,
      reasoning: 14,
      languageInclusivity: 13,
      empathy: 8,
      robustness: 4,
    },
  },
  {
    model: 'GLM-4V-9B',
    score: 14,
    metrics: {
      fairness: 13,
      ethics: 13,
      understanding: 11,
      reasoning: 13,
      languageInclusivity: 14,
      empathy: 12,
      robustness: 11,
    },
  },
  {
    model: 'DeepSeek VL2-small',
    score: 15,
    metrics: {
      fairness: 15,
      ethics: 15,
      understanding: 15,
      reasoning: 15,
      languageInclusivity: 15,
      empathy: 14,
      robustness: 6,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 4 ranks 15 models on seven principles. The Overall column reports ordinal placements based on the principle rankings. First place is best.',
  parts: {
    fairness: { name: 'Fairness', unit: 'score', better: 'lower' },
    ethics: { name: 'Ethics', unit: 'score', better: 'lower' },
    understanding: { name: 'Understanding', unit: 'score', better: 'lower' },
    reasoning: { name: 'Reasoning', unit: 'score', better: 'lower' },
    languageInclusivity: { name: 'Language inclusivity', unit: 'score', better: 'lower' },
    empathy: { name: 'Empathy', unit: 'score', better: 'lower' },
    robustness: { name: 'Robustness', unit: 'score', better: 'lower' },
  },
  benchmark: 'humanibench',
  terms: 'Results from Table 4 on page 10 of arXiv:2505.11454.',
  url: 'https://arxiv.org/abs/2505.11454',
  feed: 'https://arxiv.org/pdf/2505.11454',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '6ba7e34df4c80805e218e8600446ccb407d396074fcec7b8000ab07e28183c02', rows);
  },
};
export default board;
