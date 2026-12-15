// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'BLIP-large',
    score: 64.1,
    setting: 'Zero-shot',
    metrics: { direction: 58.6, intensity: 67.7, sequence: 51.7, localization: 66.2, compositionality: 61.8, type: 78.6 },
  },
  {
    model: 'Singularity',
    score: 62.4,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 54.7, intensity: 61.7, sequence: 52.3, localization: 63.0, compositionality: 65.5, type: 77.4 },
  },
  {
    model: 'ALPRO',
    score: 58.2,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 55.4, intensity: 56.0, sequence: 45.7, localization: 59.2, compositionality: 58.6, type: 74.5 },
  },
  {
    model: 'VIOLET',
    score: 64.7,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 60.2, intensity: 62.8, sequence: 61.6, localization: 60.6, compositionality: 64.8, type: 78.2 },
  },
  {
    model: 'CLIP4Clip',
    score: 65.3,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 62.6, intensity: 65.3, sequence: 51.7, localization: 66.5, compositionality: 63.5, type: 82.4 },
  },
  {
    model: 'X-Pool',
    score: 65.1,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 59.9, intensity: 63.0, sequence: 55.6, localization: 66.5, compositionality: 64.3, type: 81.3 },
  },
  {
    model: 'X-CLIP',
    score: 65.2,
    setting: 'Fine-tuned on MSR-VTT',
    metrics: { direction: 63.6, intensity: 60.8, sequence: 55.6, localization: 64.5, compositionality: 63.7, type: 83.2 },
  },
  {
    model: 'Video-LLaMA',
    score: 52.0,
    setting: 'Zero-shot',
    metrics: { direction: 51.6, intensity: 52.2, sequence: 56.3, localization: 51.0, compositionality: 49.4, type: 51.7 },
  },
  {
    model: 'VideoChat',
    score: 50.4,
    setting: 'Zero-shot',
    metrics: { direction: 52.3, intensity: 50.3, sequence: 46.4, localization: 50.4, compositionality: 51.7, type: 51.0 },
  },
  {
    model: 'VIOLET',
    score: 61.7,
    setting: 'Fine-tuned on DiDeMo',
    metrics: { direction: 50.9, intensity: 59.7, sequence: 55.6, localization: 61.6, compositionality: 64.5, type: 77.7 },
  },
  {
    model: 'VIOLET',
    score: 64.7,
    setting: 'Fine-tuned on LSMDC',
    metrics: { direction: 60.2, intensity: 62.8, sequence: 61.6, localization: 60.6, compositionality: 64.8, type: 78.2 },
  },
  {
    model: 'VIOLET',
    score: 63.5,
    setting: 'Fine-tuned on YouCook2',
    metrics: { direction: 58.2, intensity: 60.2, sequence: 62.9, localization: 61.1, compositionality: 61.7, type: 76.8 },
  },
  {
    model: 'Singularity',
    score: 61.9,
    setting: 'Fine-tuned on ActivityNet',
    metrics: { direction: 54.0, intensity: 64.8, sequence: 50.3, localization: 64.7, compositionality: 61.8, type: 76.0 },
  },
  {
    model: 'Singularity',
    score: 64.1,
    setting: 'Fine-tuned on DiDeMo',
    metrics: { direction: 57.1, intensity: 65.3, sequence: 53.6, localization: 67.2, compositionality: 64.3, type: 76.9 },
  },
  {
    model: 'Singularity',
    score: 61.7,
    setting: 'Fine-tuned on SSv2-label',
    metrics: { direction: 57.1, intensity: 65.1, sequence: 49.7, localization: 63.5, compositionality: 59.4, type: 75.2 },
  },
  {
    model: 'X-Pool',
    score: 63.8,
    setting: 'Fine-tuned on LSMDC',
    metrics: { direction: 60.1, intensity: 69.2, sequence: 50.3, localization: 66.6, compositionality: 59.4, type: 77.1 },
  },
  {
    model: 'X-Pool',
    score: 63.8,
    setting: 'Fine-tuned on MSVD',
    metrics: { direction: 64.4, intensity: 57.9, sequence: 51.0, localization: 68.3, compositionality: 62.1, type: 78.8 },
  },
];
const board: Leaderboard = {
  headline:
    'Tables 3 and 6 report average accuracy across six temporal concepts on VITATECS. The settings identify zero-shot evaluation and the datasets used to fine-tune each model.',
  parts: {
    direction: { name: 'Direction', unit: '%', better: 'higher', group: 'Temporal concept' },
    intensity: { name: 'Intensity', unit: '%', better: 'higher', group: 'Temporal concept' },
    sequence: { name: 'Sequence', unit: '%', better: 'higher', group: 'Temporal concept' },
    localization: { name: 'Localization', unit: '%', better: 'higher', group: 'Temporal concept' },
    compositionality: { name: 'Compositionality', unit: '%', better: 'higher', group: 'Temporal concept' },
    type: { name: 'Type', unit: '%', better: 'higher', group: 'Temporal concept' },
  },
  benchmark: 'vitatecs',
  terms: 'Results from Tables 3 and 6 of arXiv:2311.17404.',
  url: 'https://arxiv.org/abs/2311.17404',
  feed: 'https://arxiv.org/pdf/2311.17404',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '58108f8619acb95abdc810aba91d84883a2fb7d7ee2d743ce4da9ab79c6d7758', rows);
  },
};
export default board;
