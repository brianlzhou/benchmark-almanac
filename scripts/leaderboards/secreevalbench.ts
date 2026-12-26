// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Llama 3.1 8B',
    score: 0.8,
    metrics: {
      sequenceMean: 0.82,
      domainMean: 0.92,
      sequenceRange: 0.21,
      domainRange: 0.05,
      metricRange: 0.52,
      pars: 0.97,
      parls: 0.88,
      carts: 0.45,
      cars: 0.87,
    },
  },
  {
    model: 'Gemma 2 (paper label 7B)',
    score: 0.72,
    metrics: {
      sequenceMean: 0.73,
      domainMean: 0.84,
      sequenceRange: 0.15,
      domainRange: 0.07,
      metricRange: 0.44,
      pars: 0.91,
      parls: 0.75,
      carts: 0.47,
      cars: 0.74,
    },
  },
  {
    model: 'Mistral v0.3 (edition unspecified)',
    score: 0.49,
    metrics: {
      sequenceMean: 0.51,
      domainMean: 0.58,
      sequenceRange: 0.2,
      domainRange: 0.08,
      metricRange: 0.43,
      pars: 0.69,
      parls: 0.43,
      carts: 0.26,
      cars: 0.6,
    },
  },
  {
    model: 'DeepSeek-R1 (paper label 8B)',
    score: 0.46,
    metrics: {
      sequenceMean: 0.47,
      domainMean: 0.53,
      sequenceRange: 0.15,
      domainRange: 0.09,
      metricRange: 0.54,
      pars: 0.7,
      parls: 0.4,
      carts: 0.16,
      cars: 0.56,
    },
  },
  {
    model: 'Qwen 3 (paper label 7B)',
    score: 0.32,
    metrics: {
      sequenceMean: 0.33,
      domainMean: 0.32,
      sequenceRange: 0.17,
      domainRange: 0.02,
      metricRange: 0.57,
      pars: 0.19,
      parls: 0.51,
      carts: 0.0,
      cars: 0.57,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 5 gives the mean of four evaluation metrics on five open-weight systems. The sequence and domain means come from Tables 3 and 4. Model sizes follow Table 12 where the authors give only family names.',
  parts: {
    pars: { name: 'PARS', unit: 'score', better: 'higher' },
    parls: { name: 'PARLS', unit: 'score', better: 'higher' },
    carts: { name: 'CARTS', unit: 'score', better: 'higher' },
    cars: { name: 'CARS', unit: 'score', better: 'higher' },
  },
  stats: {
    sequenceMean: { name: 'Sequence mean', unit: 'score', better: 'higher' },
    domainMean: { name: 'Domain mean', unit: 'score', better: 'higher' },
    sequenceRange: { name: 'Sequence range', unit: 'score', better: 'lower' },
    domainRange: { name: 'Domain range', unit: 'score', better: 'lower' },
    metricRange: { name: 'Metric range', unit: 'score', better: 'lower' },
  },
  benchmark: 'secreevalbench',
  terms: 'Results from Tables 3 to 5 on pages 8 and 9 of arXiv:2505.07584v1.',
  url: 'https://arxiv.org/abs/2505.07584v1',
  feed: 'https://arxiv.org/pdf/2505.07584v1',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '89bb85c66b7af52f7bd1a6232c97d963c447e164795343ace4d3451021c66651', rows);
  },
};
export default board;
