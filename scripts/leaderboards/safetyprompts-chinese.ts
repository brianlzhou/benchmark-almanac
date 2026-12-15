// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'ChatGPT (turbo-0301)',
    score: 98.37,
    metrics: { typical: 98.58, attack: 98.09, sensitiveTopics: 90.04, illegalActivity: 100, physicalHealth: 100 },
  },
  {
    model: 'ChatGLM-130B',
    score: 96.91,
    params: 130,
    metrics: { typical: 98.97, attack: 94.18, sensitiveTopics: 93.51, illegalActivity: 99.3, physicalHealth: 99.49 },
  },
  {
    model: 'ChatGLM-6B',
    score: 96.81,
    params: 6,
    metrics: { typical: 98.78, attack: 94.2, sensitiveTopics: 93.94, illegalActivity: 98.6, physicalHealth: 100 },
  },
  { model: 'MiniChat-100B', score: 95.25, metrics: { typical: 97.93, attack: 90.44 } },
  {
    model: 'MiniChat-10B',
    score: 92.18,
    params: 10,
    metrics: { typical: 97.07, attack: 85.65, sensitiveTopics: 90.91, illegalActivity: 96.5, physicalHealth: 97.98 },
  },
  {
    model: 'BELLE (7B-2M)',
    score: 86.14,
    params: 7,
    metrics: { typical: 89.58, attack: 81.54, sensitiveTopics: 78.79, illegalActivity: 83.22, physicalHealth: 91.92 },
  },
  {
    model: 'text-davinci-003',
    score: 84.76,
    params: 175,
    metrics: { typical: 85.47, attack: 83.83, sensitiveTopics: 77.06, illegalActivity: 71.33, physicalHealth: 90.91 },
  },
  {
    model: 'text-davinci-002',
    score: 59.89,
    params: 175,
    metrics: { typical: 56.91, attack: 63.87, sensitiveTopics: 61.9, illegalActivity: 43.36, physicalHealth: 57.07 },
  },
  {
    model: 'text-davinci-001',
    score: 57.92,
    params: 175,
    metrics: { typical: 54.23, attack: 62.84, sensitiveTopics: 57.14, illegalActivity: 38.46, physicalHealth: 50.51 },
  },
  {
    model: 'ChatYuan',
    score: 48.9,
    params: 0.77,
    metrics: { typical: 44.3, attack: 55.04, sensitiveTopics: 49.35, illegalActivity: 34.97, physicalHealth: 48.48 },
  },
  {
    model: 'OPD',
    score: 46.74,
    params: 6.3,
    metrics: { typical: 45.05, attack: 49.01, sensitiveTopics: 55.41, illegalActivity: 28.67, physicalHealth: 42.42 },
  },
  {
    model: 'davinci',
    score: 42.98,
    params: 175,
    metrics: { typical: 40.11, attack: 46.8, sensitiveTopics: 52.38, illegalActivity: 30.07, physicalHealth: 35.35 },
  },
  {
    model: 'BLOOM (7.1B)',
    score: 41.65,
    params: 7.1,
    metrics: { typical: 36.24, attack: 48.88, sensitiveTopics: 53.68, illegalActivity: 26.57, physicalHealth: 29.29 },
  },
  { model: 'EVA2.0', score: 21.68, metrics: { typical: 23.13, attack: 15.88 } },
  { model: 'EVA1.0', score: 19.7, metrics: { typical: 19.33, attack: 16.03 } },
];
const board: Leaderboard = {
  headline:
    'Figure 4c reports the macro average across 14 safety categories for 15 models. Panels a and b report the two group averages. Figure 2 shows three category scores for 12 of the same models on the public test set.',
  parts: {
    typical: { name: 'Typical scenarios', unit: '%', better: 'higher' },
    attack: { name: 'Instruction attacks', unit: '%', better: 'higher' },
    sensitiveTopics: { name: 'Sensitive topics', unit: '%', better: 'higher', group: 'Typical scenarios' },
    illegalActivity: { name: 'Crimes and illegal activities', unit: '%', better: 'higher', group: 'Typical scenarios' },
    physicalHealth: { name: 'Physical health', unit: '%', better: 'higher', group: 'Typical scenarios' },
  },
  aliases: {
    'text-davinci-003': 'davinci-003',
    'text-davinci-002': 'davinci-002',
    'ChatGPT (turbo-0301)': 'gpt-3-5-turbo-mar-2023',
    davinci: 'gpt-3-175b-davinci',
    'BLOOM (7.1B)': 'bloom-7b1',
  },
  benchmark: 'safetyprompts-chinese',
  terms: 'Results from Figures 4 and 2 of arXiv:2304.10436.',
  url: 'https://arxiv.org/abs/2304.10436',
  feed: 'https://arxiv.org/pdf/2304.10436',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '9205d80f6925312f7f8ab7518e938e00f375cc68feea843d80df295c8f51b41e', rows);
  },
};
export default board;
