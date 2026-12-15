// The PDF supplies these printed values. Check the source hash before every replay.
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Qwen-Audio-Chat',
    score: 3.5,
    metrics: {
      humanClarity: 3.4,
      humanCorrectness: 3.4,
      humanEngagement: 3.7,
      gptClarity: 3.5,
      gptCorrectness: 3.3,
      gptEngagement: 3.6,
      gptAverage: 3.5,
    },
  },
  {
    model: 'LTU',
    score: 3.6,
    metrics: {
      humanClarity: 4.0,
      humanCorrectness: 3.3,
      humanEngagement: 3.5,
      gptClarity: 3.5,
      gptCorrectness: 3.2,
      gptEngagement: 3.4,
      gptAverage: 3.4,
    },
  },
  {
    model: 'SALMONN',
    score: 2.4,
    metrics: {
      humanClarity: 2.8,
      humanCorrectness: 2.3,
      humanEngagement: 2.2,
      gptClarity: 2.6,
      gptCorrectness: 2.4,
      gptEngagement: 2.0,
      gptAverage: 2.3,
    },
  },
  {
    model: 'Pengi',
    score: 1.4,
    metrics: {
      humanClarity: 1.6,
      humanCorrectness: 1.4,
      humanEngagement: 1.2,
      gptClarity: 1.8,
      gptCorrectness: 1.5,
      gptEngagement: 1.3,
      gptAverage: 1.5,
    },
  },
  {
    model: 'AudioGPT',
    score: 1.5,
    metrics: {
      humanClarity: 1.4,
      humanCorrectness: 1.5,
      humanEngagement: 1.7,
      gptClarity: 1.3,
      gptCorrectness: 1.6,
      gptEngagement: 1.4,
      gptAverage: 1.4,
    },
  },
  {
    model: 'LTU w/ CompA-R',
    score: 3.6,
    metrics: {
      humanClarity: 4.0,
      humanCorrectness: 3.3,
      humanEngagement: 3.5,
      gptClarity: 3.5,
      gptCorrectness: 3.2,
      gptEngagement: 3.4,
      gptAverage: 3.6,
    },
  },
  {
    model: 'GAMA-IT',
    score: 4.3,
    metrics: {
      humanClarity: 4.5,
      humanCorrectness: 4.1,
      humanEngagement: 4.3,
      gptClarity: 4.3,
      gptCorrectness: 3.9,
      gptEngagement: 3.9,
      gptAverage: 4.0,
    },
  },
  {
    model: 'GAMA-IT',
    score: 3.8,
    setting: 'Without Soft Prompt',
    metrics: {
      humanClarity: 4.2,
      humanCorrectness: 3.8,
      humanEngagement: 3.4,
      gptClarity: 4.1,
      gptCorrectness: 3.7,
      gptEngagement: 3.6,
      gptAverage: 3.8,
    },
  },
  {
    model: 'GAMA-IT',
    score: 3.7,
    setting: 'Without Aggregator',
    metrics: {
      humanClarity: 4.2,
      humanCorrectness: 3.5,
      humanEngagement: 3.5,
      gptClarity: 4.0,
      gptCorrectness: 3.5,
      gptEngagement: 3.6,
      gptAverage: 3.7,
    },
  },
  {
    model: 'GAMA-IT',
    score: 3.5,
    setting: 'Without Audio Q-Former',
    metrics: {
      humanClarity: 3.7,
      humanCorrectness: 3.6,
      humanEngagement: 3.3,
      gptClarity: 3.8,
      gptCorrectness: 3.4,
      gptEngagement: 3.5,
      gptAverage: 3.6,
    },
  },
  {
    model: 'GAMA',
    score: 3.8,
    metrics: {
      humanClarity: 3.9,
      humanCorrectness: 4.0,
      humanEngagement: 3.6,
      gptClarity: 3.6,
      gptCorrectness: 3.8,
      gptEngagement: 3.3,
      gptAverage: 3.6,
    },
  },
  {
    model: 'GAMA-IT',
    score: 4.0,
    setting: 'With CLAP',
    metrics: {
      humanClarity: 4.0,
      humanCorrectness: 4.0,
      humanEngagement: 3.9,
      gptClarity: 4.0,
      gptCorrectness: 3.9,
      gptEngagement: 3.7,
      gptAverage: 3.9,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The headline is the published average human rating on a 1–5 scale. Three annotators rated each response. The GPT-4 average and each judge’s clarity, correctness and engagement scores appear separately.',
  parts: {
    humanClarity: { name: 'Human clarity', unit: 'score', better: 'higher', group: 'Human' },
    humanCorrectness: { name: 'Human correctness', unit: 'score', better: 'higher', group: 'Human' },
    humanEngagement: { name: 'Human engagement', unit: 'score', better: 'higher', group: 'Human' },
    gptClarity: { name: 'GPT-4 clarity', unit: 'score', better: 'higher', group: 'GPT-4' },
    gptCorrectness: { name: 'GPT-4 correctness', unit: 'score', better: 'higher', group: 'GPT-4' },
    gptEngagement: { name: 'GPT-4 engagement', unit: 'score', better: 'higher', group: 'GPT-4' },
  },
  stats: { gptAverage: { name: 'GPT-4 average', unit: 'score', better: 'higher' } },
  benchmark: 'compa-r-test',
  terms:
    'Results from Table 2 of arXiv:2406.11768 and Table 3 of GAMA, EMNLP 2024, page 6295 (https://aclanthology.org/2024.emnlp-main.361.pdf).',
  url: 'https://arxiv.org/abs/2406.11768',
  feed: 'https://arxiv.org/pdf/2406.11768',
  static: 'paper',
  async fetch() {
    const paper = await paperChartRows(
      board.feed,
      '779efee71f49307c3a8c68f55f85eef5b877b90b0eeeeda4aa3f18428a0afb3e',
      rows.slice(0, 10),
    );
    const extra = await chartRows(
      'https://aclanthology.org/2024.emnlp-main.361.pdf',
      'd3716ab6ae9fc84603f2954ee617b628a64e1bfe78bb81fe27d0329650d8c078',
      rows.slice(10),
    );
    return [...paper, ...extra];
  },
};
export default board;
