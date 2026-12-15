import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 3, PDF page 5, left column, lines 1–44. Benchmark definition on page 3 and §5.1 on pages 3–4.
const rows: PaperComponents[] = [
  {
    model: 'PaLM-8b',
    metrics: { implies: 54.0, impliedBy: 51.0 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 8,
  },
  {
    model: 'PaLM-8b',
    metrics: { implies: 51.3, impliedBy: 57.7 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 8,
  },
  {
    model: 'PaLM-8b',
    metrics: { implies: 51.0, impliedBy: 55.3 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 8,
  },
  {
    model: 'PaLM-62b',
    metrics: { implies: 53.7, impliedBy: 53.0 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 62,
  },
  {
    model: 'PaLM-62b',
    metrics: { implies: 62.0, impliedBy: 58.0 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 62,
  },
  {
    model: 'PaLM-62b',
    metrics: { implies: 66.3, impliedBy: 65.3 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 62,
  },
  {
    model: 'PaLM-540b',
    metrics: { implies: 89.7, impliedBy: 71.3 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 540,
  },
  {
    model: 'PaLM-540b',
    metrics: { implies: 97.0, impliedBy: 84.7 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 540,
  },
  {
    model: 'PaLM-540b',
    metrics: { implies: 96.3, impliedBy: 92.3 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 540,
  },
  {
    model: 'GPT-3-Ada',
    metrics: { implies: 52.3, impliedBy: 53.0 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Ada',
    metrics: { implies: 49.0, impliedBy: 53.0 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Ada',
    metrics: { implies: 51.3, impliedBy: 46.3 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Babbage',
    metrics: { implies: 50.7, impliedBy: 50.7 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Babbage',
    metrics: { implies: 51.0, impliedBy: 50.3 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Babbage',
    metrics: { implies: 51.3, impliedBy: 52.0 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Curie',
    metrics: { implies: 50.7, impliedBy: 55.0 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Curie',
    metrics: { implies: 57.3, impliedBy: 53.7 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-Curie',
    metrics: { implies: 55.7, impliedBy: 50.0 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-DaVinci',
    metrics: { implies: 89.3, impliedBy: 77.3 },
    setting: '0-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-DaVinci',
    metrics: { implies: 97.7, impliedBy: 88.0 },
    setting: '1-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'GPT-3-DaVinci',
    metrics: { implies: 98.7, impliedBy: 95.7 },
    setting: '5-shot binary choice',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'DeBERTaV3-NLI-small',
    metrics: { implies: 78.0, impliedBy: 74.0 },
    setting: '0-shot binary choice · NLI transfer',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 0.044,
  },
  {
    model: 'DeBERTaV3-NLI-base',
    metrics: { implies: 82.7, impliedBy: 70.7 },
    setting: '0-shot binary choice · NLI transfer',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
  },
  {
    model: 'DeBERTaV3-NLI-large',
    metrics: { implies: 80.0, impliedBy: 76.7 },
    setting: '0-shot binary choice · NLI transfer',
    link: 'https://arxiv.org/pdf/2210.07993#page=5',
    params: 0.304,
  },
];

const board: Leaderboard = {
  benchmark: 'miqa',
  url: 'https://arxiv.org/abs/2210.07993',
  feed: 'https://arxiv.org/pdf/2210.07993',
  terms: 'Results from arXiv:2210.07993.',
  static: 'paper',
  headline:
    'We average the two published binary-choice accuracies for 150 questions each, separately for each shot setting.',
  parts: {
    implies: { name: 'Implies', unit: '%', better: 'higher', group: 'Question direction' },
    impliedBy: { name: 'Implied by', unit: '%', better: 'higher', group: 'Question direction' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '0b1641835c0d35cf98c70e6600d142a6255f406f32bfa23a359d14e6ded5eb29',
      completePaperScores(rows, { kind: 'mean', keys: ['implies', 'impliedBy'] }),
    );
  },
};
export default board;
