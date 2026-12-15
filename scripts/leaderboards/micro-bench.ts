import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 1, page 7, all three macro-accuracy columns matched by model.
const rows: PaperComponents[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: { coarse: 62.68, coarseCi: 0.35, fine: 51.73, fineCi: 0.82, reasoning: 62.0, reasoningCi: 9.0 },
  },
  {
    model: 'CogVLM',
    metrics: { coarse: 52.05, coarseCi: 0.35, reasoning: 41.0, reasoningCi: 10.0, fine: 28.18, fineCi: 0.7 },
  },
  {
    model: 'BiomedCLIP',
    metrics: { fine: 34.65, fineCi: 0.75, coarse: 47.57, coarseCi: 0.34, reasoning: 25.0, reasoningCi: 8.0 },
  },
  {
    model: 'QwenVLM',
    metrics: { reasoning: 41.0, reasoningCi: 10.0, coarse: 49.85, coarseCi: 0.35, fine: 27.81, fineCi: 0.7 },
  },
  {
    model: 'CONCH',
    metrics: { fine: 33.64, fineCi: 0.72, reasoning: 18.0, reasoningCi: 7.0, coarse: 27.84, coarseCi: 0.31 },
  },
  {
    model: 'ALIGN',
    metrics: { fine: 31.9, fineCi: 0.72, coarse: 40.7, coarseCi: 0.34, reasoning: 31.0, reasoningCi: 9.0 },
  },
  {
    model: 'OpenCLIP',
    metrics: { reasoning: 38.33, reasoningCi: 8.33, coarse: 36.34, coarseCi: 0.33, fine: 29.36, fineCi: 0.69 },
  },
  {
    model: 'CLIP',
    metrics: { fine: 30.09, fineCi: 0.71, reasoning: 28.0, reasoningCi: 9.0, coarse: 35.41, coarseCi: 0.34 },
  },
  {
    model: 'PaliGemma',
    metrics: { coarse: 36.29, coarseCi: 0.33, reasoning: 25.0, reasoningCi: 8.0, fine: 21.29, fineCi: 0.64 },
  },
  {
    model: 'QuiltNet',
    metrics: { fine: 27.85, fineCi: 0.69, coarse: 26.58, coarseCi: 0.31, reasoning: 13.0, reasoningCi: 6.0 },
  },
  {
    model: 'PLIP',
    metrics: { coarse: 31.11, coarseCi: 0.32, fine: 25.49, fineCi: 0.68, reasoning: 17.0, reasoningCi: 7.0 },
  },
];

const board: Leaderboard = {
  benchmark: 'micro-bench',
  url: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/36b31e1bb8ecd4f4081686448e9eff2d-Paper-Datasets_and_Benchmarks_Track.pdf',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/36b31e1bb8ecd4f4081686448e9eff2d-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'The authors report the results in the paper in the NeurIPS proceedings.',
  static: 'paper',
  headline:
    'Mean of the three reported macro-accuracies for coarse perception, fine perception and reasoning. The leaderboard assigns equal weight to the task families.',
  parts: {
    coarse: { name: 'Coarse perception', unit: '%', better: 'higher' },
    fine: { name: 'Fine perception', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', unit: '%', better: 'higher' },
  },
  stats: {
    coarseCi: { name: 'Coarse perception · bootstrap interval half-width', unit: '%' },
    fineCi: { name: 'Fine perception · bootstrap interval half-width', unit: '%' },
    reasoningCi: { name: 'Reasoning · bootstrap interval half-width', unit: '%' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '0a2ef5412f647a9542ccf6a582fd17260f7bdc3d75db2b37ab6e0e9159f5dd29',
      completePaperScores(rows, { kind: 'mean', keys: ['coarse', 'fine', 'reasoning'] }),
    );
  },
};
export default board;
