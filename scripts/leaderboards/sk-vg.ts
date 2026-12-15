// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'MAttNet', score: 25.28 },
  { model: 'Neural module tree networks (D. Liu et al., 2019)', score: 25.24 },
  { model: 'Cross-modal attention-guided erasing (X. Liu et al., 2019)', score: 26.08 },
  { model: 'One-stage visual grounding (Z. Yang et al., 2019)', score: 16.3 },
  { model: 'ReSC', score: 36.68 },
  {
    model: 'KeViLI',
    score: 28.71,
    setting: 'Query',
    metrics: { easy: 32.53, medium: 25.23, hard: 25.7, small: 0.8, mediumArea: 14.44, large: 34.02 },
  },
  {
    model: 'KeViLI',
    score: 30.01,
    setting: 'Query and knowledge',
    metrics: { easy: 33.75, medium: 26.55, hard: 27.14, small: 1.2, mediumArea: 12.85, large: 35.94 },
  },
  {
    model: 'LeViLM',
    score: 29.75,
    setting: 'Zero-shot, query, highest score',
    metrics: { easy: 49.97, medium: 18.23, hard: 6.71, small: 24.2, mediumArea: 33.33, large: 29.64 },
  },
  {
    model: 'LeViLM',
    score: 29.77,
    setting: 'Zero-shot, query, random selection above 0.5',
    metrics: { easy: 48.28, medium: 18.88, hard: 9.01, small: 23.2, mediumArea: 33.12, large: 29.79 },
  },
  {
    model: 'LeViLM',
    score: 7.55,
    setting: 'Zero-shot, query and knowledge, highest score',
    metrics: { easy: 13.08, medium: 4.38, hard: 1.26, small: 2.2, mediumArea: 5.94, large: 8.36 },
  },
  {
    model: 'LeViLM',
    score: 7.78,
    setting: 'Zero-shot, query and knowledge, random selection above 0.5',
    metrics: { easy: 12.88, medium: 4.71, hard: 2.12, small: 2.2, mediumArea: 5.73, large: 8.69 },
  },
  {
    model: 'LeViLM',
    score: 44.97,
    setting: 'Linear probe, query, highest score',
    metrics: { easy: 72.03, medium: 31.86, hard: 11.7, small: 50.6, mediumArea: 57.54, large: 42.13 },
  },
  {
    model: 'LeViLM',
    score: 44.82,
    setting: 'Linear probe, query, random selection above 0.5',
    metrics: { easy: 66.91, medium: 32.68, hard: 19.16, small: 48.2, mediumArea: 56.48, large: 42.36 },
  },
  {
    model: 'LeViLM',
    score: 35.71,
    setting: 'Linear probe, query and knowledge, highest score',
    metrics: { easy: 60.4, medium: 25.07, hard: 3.96, small: 41.2, mediumArea: 48.51, large: 32.84 },
  },
  {
    model: 'LeViLM',
    score: 35.89,
    setting: 'Linear probe, query and knowledge, random selection above 0.5',
    metrics: { easy: 57, medium: 24.41, hard: 11.24, small: 39.4, mediumArea: 47.13, large: 33.49 },
  },
  {
    model: 'LeViLM',
    score: 37.25,
    setting: 'Linear probe, query, knowledge and linguistic structure, highest score',
    metrics: { easy: 62.09, medium: 26.98, hard: 4.88, small: 42.2, mediumArea: 49.47, large: 34.54 },
  },
  {
    model: 'LeViLM',
    score: 36.91,
    setting: 'Linear probe, query, knowledge and linguistic structure, random selection above 0.5',
    metrics: { easy: 58.03, medium: 25.83, hard: 11.82, small: 40.2, mediumArea: 46.92, large: 34.76 },
  },
  {
    model: 'LeViLM',
    score: 57.18,
    setting: 'Fine-tuned, query, highest score',
    metrics: { easy: 80.35, medium: 46.8, hard: 27.83, small: 65, mediumArea: 66.77, large: 54.67 },
  },
  {
    model: 'LeViLM',
    score: 57.29,
    setting: 'Fine-tuned, query, random selection above 0.5',
    metrics: { easy: 80.15, medium: 46.63, hard: 28.74, small: 65, mediumArea: 65.39, large: 55.06 },
  },
  {
    model: 'LeViLM',
    score: 70.7,
    setting: 'Fine-tuned, query and knowledge, highest score',
    metrics: { easy: 84.51, medium: 63.16, hard: 54.62, small: 68.2, mediumArea: 72.51, large: 70.62 },
  },
  {
    model: 'LeViLM',
    score: 70.49,
    setting: 'Fine-tuned, query and knowledge, random selection above 0.5',
    metrics: { easy: 84.28, medium: 62.67, hard: 54.73, small: 68.8, mediumArea: 72.51, large: 70.29 },
  },
  {
    model: 'LeViLM',
    score: 72.57,
    setting: 'Fine-tuned, query, knowledge and linguistic structure, highest score',
    metrics: { easy: 84.08, medium: 65.52, hard: 59.95, small: 70, mediumArea: 71.02, large: 73.1 },
  },
  {
    model: 'LeViLM',
    score: 71.93,
    setting: 'Fine-tuned, query, knowledge and linguistic structure, random selection above 0.5',
    metrics: { easy: 83.72, medium: 64.97, hard: 58.75, small: 70, mediumArea: 71.44, large: 72.21 },
  },
];
const board: Leaderboard = {
  headline:
    'The paper reports SK-VG grounding accuracy at an intersection-over-union threshold of 0.5. Table 2 splits accuracy by query difficulty and target area. It distinguishes highest-score and random selection.',
  parts: {
    easy: { name: 'Easy', unit: '%', better: 'higher', group: 'Query difficulty' },
    medium: { name: 'Medium', unit: '%', better: 'higher', group: 'Query difficulty' },
    hard: { name: 'Hard', unit: '%', better: 'higher', group: 'Query difficulty' },
    small: { name: 'Small', unit: '%', better: 'higher', group: 'Target area' },
    mediumArea: { name: 'Medium', unit: '%', better: 'higher', group: 'Target area' },
    large: { name: 'Large', unit: '%', better: 'higher', group: 'Target area' },
  },
  benchmark: 'sk-vg',
  terms: 'Results from Tables 1 and 2 on pages 6–7, with citation keys on pages 9–10 of arXiv:2307.11558.',
  url: 'https://arxiv.org/abs/2307.11558',
  feed: 'https://arxiv.org/pdf/2307.11558',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '213e598cea730bdd979887fd6d4dea2523e97aa2a6981fc1844a4b0d722221e6', rows);
  },
};
export default board;
