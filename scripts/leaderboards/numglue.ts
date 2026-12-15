// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT3',
    score: 4.9,
    setting: 'Zero-shot',
    metrics: { task1: 0, task2: 1, task3: 11, task4: 2, task5: 0, task6: 17, task7: 6, task8: 2 },
  },
  {
    model: 'GPT3-Instruct',
    score: 8.1,
    setting: 'Zero-shot',
    metrics: { task1: 2, task2: 1, task3: 7, task4: 3, task5: 3, task6: 29, task7: 17, task8: 3 },
  },
  {
    model: 'GPT3',
    score: 37.4,
    setting: 'Few-shot, task-specific',
    trials: 5,
    metrics: { task1: 44, task2: 42, task3: 46, task4: 40, task5: 10, task6: 42, task7: 35, task8: 40 },
  },
  {
    model: 'GPT3-Instruct',
    score: 35.9,
    setting: 'Few-shot, task-specific',
    trials: 5,
    metrics: { task1: 40, task2: 39, task3: 51, task4: 33, task5: 13, task6: 43, task7: 35, task8: 33 },
  },
  {
    model: 'GPT3',
    score: 12.5,
    setting: 'Few-shot, multi-task',
    trials: 5,
    metrics: { task1: 0, task2: 3, task3: 27, task4: 1, task5: 7, task6: 28, task7: 30, task8: 4 },
  },
  {
    model: 'GPT3-Instruct',
    score: 15.1,
    setting: 'Few-shot, multi-task',
    trials: 5,
    metrics: { task1: 1, task2: 2, task3: 37, task4: 2, task5: 6, task6: 35, task7: 31, task8: 7 },
  },
  {
    model: 'GPT3-13B',
    score: 32.7,
    setting: 'Fine-tuning, multi-task',
    params: 13,
    metrics: { task1: 21.5, task2: 40.7, task3: 71.2, task4: 11.1, task5: 6.3, task6: 48.2, task7: 48, task8: 14.2 },
  },
  {
    model: 'Ex-NumNet',
    score: 43.4,
    setting: 'Fine-tuning, single-task',
    metrics: { task1: 0, task2: 37.8, task3: 50.8, task4: 22.2, task5: 66.6, task6: 71.6, task7: 85.9, task8: 12.2 },
  },
  {
    model: 'Ex-NumNet',
    score: 46.8,
    setting: 'Fine-tuning, multi-task',
    metrics: { task1: 0, task2: 37.5, task3: 58, task4: 31.4, task5: 68.2, task6: 70.2, task7: 85.7, task8: 23.2 },
  },
  {
    model: 'Ex-NumNet',
    score: 46.6,
    setting: 'Fine-tuning, multi-task + IR',
    metrics: { task1: 5.6, task2: 37.5, task3: 46.6, task4: 36.4, task5: 68.6, task6: 69.6, task7: 85.9, task8: 22.4 },
  },
  {
    model: 'Ex-NumNet',
    score: 48.8,
    setting: 'Fine-tuning, multi-task + conditional IR',
    metrics: { task1: 7.4, task2: 38.8, task3: 58, task4: 36.8, task5: 69.2, task6: 70.8, task7: 85.8, task8: 23.6 },
  },
  {
    model: 'Ex-NumNet',
    score: 42,
    setting: 'Fine-tuning, multi-task + oversampling',
    metrics: { task1: 7.4, task2: 38.8, task3: 47.8, task4: 35.9, task5: 44.3, task6: 53.7, task7: 85.4, task8: 22.4 },
  },
];
const board: Leaderboard = {
  headline: 'Table 2 reports the NumGLUE Score across eight tasks and gives the test F1 for each task.',
  parts: {
    task1: { name: 'Commonsense + arithmetic', unit: '%', better: 'higher' },
    task2: { name: 'Domain-specific + arithmetic', unit: '%', better: 'higher' },
    task3: { name: 'Commonsense + quantitative comparison', unit: '%', better: 'higher' },
    task4: { name: 'Fill in the blanks', unit: '%', better: 'higher' },
    task5: { name: 'Reading comprehension + explicit numerical reasoning', unit: '%', better: 'higher' },
    task6: { name: 'Reading comprehension + implicit numerical reasoning', unit: '%', better: 'higher' },
    task7: { name: 'Quantitative NLI', unit: '%', better: 'higher' },
    task8: { name: 'Arithmetic word problems', unit: '%', better: 'higher' },
  },
  benchmark: 'numglue',
  terms: 'Results from Table 2 (p. 7) of arXiv:2204.05660.',
  url: 'https://arxiv.org/abs/2204.05660',
  feed: 'https://arxiv.org/pdf/2204.05660',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '8b3f3f8db68015bef010bd986e8450cca3486abc3ed947adb993f89f439b52e8', rows);
  },
};
export default board;
