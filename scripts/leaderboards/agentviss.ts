import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §3, Table 2 (S3.T2), §§4.1–4.2, Table 3 (S5.T3), Appendices B–E, G and H. Tables 11, 12 and 14 (A3.T11, A4.T12 and A5.T14).
const rows: PaperComponents[] = [
  {
    model: 'Claude-Sonnet-4.6',
    metrics: {
      expression: 97.78,
      characteristic: 97.91,
      regulation: 71.75,
      outcome: 90.64,
      efficiency: 23.3,
      descriptionRating: 2.94,
      rating1: 0.0,
      rating2: 6.2,
      rating3: 93.8,
      groupRating: 2.8,
      portraitRating: 2.95,
    },
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'Claude-Sonnet-4.6',
    metrics: { expression: 97.52, characteristic: 97.91, regulation: 34.1, outcome: 88.8, efficiency: 12.09 },
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'GLM-4.6V',
    metrics: { expression: 97.35, characteristic: 97.91, regulation: 47.39, outcome: 70.47, efficiency: 23.85 },
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'GLM-4.6V',
    metrics: { expression: 97.82, characteristic: 97.44, regulation: 25.81, outcome: 67.56, efficiency: 14.96 },
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'GPT-5.4',
    metrics: { expression: 82.18, characteristic: 85.47, regulation: 31.37, outcome: 79.7, efficiency: 17.62 },
    open: false,
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'GPT-5.4',
    metrics: { expression: 88.12, characteristic: 89.7, regulation: 25.56, outcome: 82.91, efficiency: 12.71 },
    open: false,
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'InternVL3.5-241B-A28B',
    metrics: { expression: 90.68, characteristic: 94.79, regulation: 31.32, outcome: 57.14, efficiency: 28.04 },
    params: 241,
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'InternVL3.5-241B-A28B',
    metrics: { expression: 92.31, characteristic: 93.76, regulation: 27.48, outcome: 59.53, efficiency: 27.61 },
    params: 241,
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'Qwen3.5-122B-A10B',
    metrics: {
      expression: 97.14,
      characteristic: 96.88,
      regulation: 61.71,
      outcome: 77.99,
      efficiency: 43.03,
      descriptionRating: 2.71,
      rating1: 5.0,
      rating2: 18.8,
      rating3: 76.2,
      groupRating: 1.8,
      portraitRating: 2.77,
    },
    params: 122,
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'Qwen3.5-122B-A10B',
    metrics: { expression: 96.41, characteristic: 95.81, regulation: 30.64, outcome: 77.56, efficiency: 29.39 },
    params: 122,
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'Qwen3.5-27B',
    metrics: {
      expression: 96.37,
      characteristic: 97.61,
      regulation: 56.28,
      outcome: 77.35,
      efficiency: 50.81,
      descriptionRating: 2.58,
      rating1: 6.2,
      rating2: 30.0,
      rating3: 63.8,
      groupRating: 1.4,
      portraitRating: 2.65,
    },
    params: 27,
    open: true,
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'Qwen3.5-27B',
    metrics: { expression: 96.71, characteristic: 96.54, regulation: 33.97, outcome: 76.15, efficiency: 20.8 },
    params: 27,
    open: true,
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
  {
    model: 'Qwen3.5-9B',
    metrics: {
      expression: 95.98,
      characteristic: 95.43,
      regulation: 47.35,
      outcome: 72.86,
      efficiency: 36.01,
      descriptionRating: 2.09,
      rating1: 22.5,
      rating2: 46.2,
      rating3: 31.2,
      groupRating: 1.2,
      portraitRating: 2.15,
    },
    params: 9,
    setting:
      'Verbalized-vision, 15-turn limit, temperature 0.8, max 30,000 tokens, visual description at 0.2, 448 × 448',
  },
  {
    model: 'Qwen3.5-9B',
    metrics: { expression: 89.15, characteristic: 89.62, regulation: 40.9, outcome: 62.69, efficiency: 27.42 },
    params: 9,
    setting: 'Direct-vision, 15-turn limit, temperature 0.8, max 30,000 tokens',
  },
];

const board: Leaderboard = {
  benchmark: 'agentviss',
  url: 'https://arxiv.org/abs/2606.15152',
  feed: 'https://arxiv.org/html/2606.15152',
  terms: 'Results from arXiv:2606.15152.',
  static: 'paper',
  headline:
    'We average the four normalized task scores equally over 585 roles in 15-turn simulations, separately for direct and verbalized vision.',
  parts: {
    expression: { name: 'Expression', unit: '%', better: 'higher', group: 'Role enactment' },
    characteristic: { name: 'Characteristic', unit: '%', better: 'higher', group: 'Role enactment' },
    regulation: { name: 'Interaction regulation', unit: '%', better: 'higher', group: 'Interaction management' },
    outcome: { name: 'Interaction outcome', unit: '%', better: 'higher', group: 'Interaction management' },
  },
  stats: {
    efficiency: {
      name: 'Interaction regulation efficiency',
      unit: 'score',
      better: 'higher',
      note: 'Task score points per 1,000 public-message characters.',
    },
    descriptionRating: {
      name: 'Visual description rating',
      unit: 'rating',
      better: 'higher',
      note: 'Human mean on a 1–3 scale over 160 verbalized descriptions from 10 scenarios.',
    },
    groupRating: {
      name: 'Group image rating',
      unit: 'rating',
      better: 'higher',
      note: 'Human mean on a 1–3 scale for 10 group descriptions.',
    },
    portraitRating: {
      name: 'Portrait rating',
      unit: 'rating',
      better: 'higher',
      note: 'Human mean on a 1–3 scale for 150 portrait descriptions.',
    },
    rating1: {
      name: 'Visual descriptions rated 1 of 3',
      unit: '%',
      better: 'lower',
      note: 'Share of 160 descriptions in the human review of the verbalized vision setting.',
    },
    rating2: {
      name: 'Visual descriptions rated 2 of 3',
      unit: '%',
      note: 'Share of 160 descriptions in the human review of the verbalized vision setting.',
    },
    rating3: {
      name: 'Visual descriptions rated 3 of 3',
      unit: '%',
      better: 'higher',
      note: 'Share of 160 descriptions in the human review of the verbalized vision setting.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8a60f4210c9a27a752a31879f8fe39729a4b8f2f81e6c34cc0d6b8b176023aa7',
      completePaperScores(rows, { kind: 'mean', keys: ['expression', 'characteristic', 'regulation', 'outcome'] }),
    );
  },
};
export default board;
