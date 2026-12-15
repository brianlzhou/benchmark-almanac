import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Text2Analysis, arXiv:2312.13671v1, PDF p. 7, Table 2, Overall pass@1 and Table 3.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4 32K',
    score: 41.01,
    metrics: {
      ecr: 69.46,
      operationsecr: 86.76,
      operations: 56.82,
      insightsecr: 71.41,
      insights: 7.31,
      forecastecr: 5.13,
      forecast: 35.71,
      chartecr: 79.62,
      chart: 54.36,
      corr: 0.1,
      rmse: 0.27,
      mae: 0.24,
      medae: 0.27,
    },
    setting: 'Temperature 0, maximum length 4096',
  },
  {
    model: 'StarChat-α',
    score: 32.88,
    metrics: {
      ecr: 39.6,
      operationsecr: 61.08,
      operations: 48.34,
      insightsecr: 18.16,
      insights: 14.29,
      forecastecr: 6.59,
      forecast: 0,
      chartecr: 54.09,
      chart: 32.84,
    },
    setting: 'Temperature 0.2, up to 1024 new tokens',
  },
  {
    model: 'StarChat-β',
    score: 32.88,
    metrics: {
      ecr: 60.06,
      operationsecr: 46.2,
      operations: 41.46,
      insightsecr: 41.22,
      insights: 10.92,
      forecastecr: 15.75,
      forecast: 2.33,
      chartecr: 88.91,
      chart: 38.54,
      corr: 0.16,
      rmse: 0.76,
      mae: 0.76,
      medae: 0.73,
    },
    setting: 'Temperature 0.2, up to 1024 new tokens',
  },
  {
    model: 'CodeGen2.5 7B Instruct',
    score: 19.39,
    metrics: {
      ecr: 30.83,
      operationsecr: 30.7,
      operations: 36.7,
      insightsecr: 28.16,
      insights: 18.56,
      forecastecr: 0.73,
      forecast: 0,
      chartecr: 39.95,
      chart: 15.58,
    },
    setting: 'Temperature 0.2, up to 1024 new tokens',
  },
];

const board: Leaderboard = {
  benchmark: 'text2analysis',
  url: 'https://arxiv.org/abs/2312.13671v1',
  feed: 'https://arxiv.org/pdf/2312.13671v1',
  terms: 'Results from arXiv:2312.13671v1.',
  static: 'paper',
  headline:
    'The authors report overall pass@1 as the percentage of executable programs that give the correct result.',
  parts: {
    operations: { name: 'Rudimentary Operations pass@1', unit: '%', better: 'higher' },
    insights: { name: 'Basic Insights pass@1', unit: '%', better: 'higher' },
    forecast: { name: 'Forecasting pass@1', unit: '%', better: 'higher' },
    chart: { name: 'Chart Generation pass@1', unit: '%', better: 'higher' },
  },
  stats: {
    ecr: { name: 'Executable code ratio', unit: '%', better: 'higher' },
    operationsecr: { name: 'Rudimentary Operations executable code ratio', unit: '%', better: 'higher' },
    insightsecr: { name: 'Basic Insights executable code ratio', unit: '%', better: 'higher' },
    forecastecr: { name: 'Forecasting executable code ratio', unit: '%', better: 'higher' },
    chartecr: { name: 'Chart Generation executable code ratio', unit: '%', better: 'higher' },
    corr: {
      name: 'Forecasting correlation',
      unit: 'score',
      note: 'The paper compares positive correlations with 1.',
      better: 'higher',
    },
    rmse: { name: 'Forecasting RMSE', unit: 'score', better: 'lower' },
    mae: { name: 'Forecasting MAE', unit: 'score', better: 'lower' },
    medae: { name: 'Forecasting median absolute error', unit: 'score', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'f305fe21f57051cfc57904272c496b5bc1ee71e4738ad7de68367a13ac4182dc', rows);
  },
};
export default board;
