import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Tables 2–3, page 7. Evaluated systems paragraph for checkpoint labels.
const rows: LeaderboardRow[] = [
  {
    model: 'DeepSeek-R1-Distill-Qwen',
    setting: 'Stage 1',
    metrics: { auroc: 40.5, mr: 32.6, nmr: 3.5, valid: 98.3 },
    score: 18.1,
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen',
    setting: 'Stage 2',
    metrics: { auroc: 51.4, mr: 61.7, nmr: 3.0, valid: 97.2 },
    score: 32.4,
  },
  {
    model: 'DeepSeek-R1-Distill-Qwen',
    setting: 'Stage 3',
    metrics: {
      auroc: 52.4,
      mr: 69.8,
      nmr: 2.3,
      valid: 92.9,
      predMr: 68.9,
      predNmr: 2.1,
      uncertain: 21.9,
      invalid: 7.1,
    },
    score: 36.0,
  },
  {
    model: 'Qwen3-8B',
    setting: 'Stage 1',
    metrics: { auroc: 49.9, mr: 31.6, nmr: 0.0, valid: 96.6 },
    score: 15.8,
  },
  {
    model: 'Qwen3-8B',
    setting: 'Stage 2',
    metrics: { auroc: 49.7, mr: 38.7, nmr: 0.0, valid: 96.2 },
    score: 19.3,
  },
  {
    model: 'Qwen3-8B',
    setting: 'Stage 3',
    metrics: {
      auroc: 48.4,
      mr: 48.3,
      nmr: 0.0,
      valid: 97.0,
      predMr: 48.3,
      predNmr: 0.0,
      uncertain: 48.7,
      invalid: 3.0,
    },
    score: 24.1,
  },
  {
    model: 'Goedel-Prover-V2-32B',
    setting: 'Stage 1',
    metrics: { auroc: 30.0, mr: 0.1, nmr: 0.3, valid: 68.3 },
    score: 0.2,
  },
  {
    model: 'Goedel-Prover-V2-32B',
    setting: 'Stage 2',
    metrics: { auroc: 51.3, mr: 2.5, nmr: 0.3, valid: 18.9 },
    score: 1.4,
  },
  {
    model: 'Goedel-Prover-V2-32B',
    setting: 'Stage 3',
    metrics: {
      auroc: 53.1,
      mr: 1.7,
      nmr: 0.2,
      valid: 13.5,
      predMr: 1.5,
      predNmr: 0.2,
      uncertain: 11.8,
      invalid: 86.5,
    },
    score: 1.0,
  },
  {
    model: 'Kimina-Prover-Distill-8B',
    setting: 'Stage 1',
    metrics: { auroc: 49.5, mr: 0.1, nmr: 18.6, valid: 18.8 },
    score: 9.3,
  },
  {
    model: 'Kimina-Prover-Distill-8B',
    setting: 'Stage 2',
    metrics: { auroc: 51.9, mr: 0.0, nmr: 8.2, valid: 9.5 },
    score: 4.1,
  },
  {
    model: 'Kimina-Prover-Distill-8B',
    setting: 'Stage 3',
    metrics: {
      auroc: 51.6,
      mr: 0.0,
      nmr: 9.0,
      valid: 11.3,
      predMr: 0.0,
      predNmr: 11.3,
      uncertain: 0.0,
      invalid: 88.7,
    },
    score: 4.5,
  },
];

const board: Leaderboard = {
  benchmark: 'mathlibpr',
  url: 'https://arxiv.org/abs/2605.07147',
  feed: 'https://arxiv.org/pdf/2605.07147',
  terms: 'Results from arXiv:2605.07147.',
  static: 'paper',
  headline:
    'Balanced accuracy across merge-ready and not-merge-ready reviews. Each stage supplies different context. Only full-benchmark runs appear here.',
  stats: {
    auroc: { name: 'AUROC', unit: '%', better: 'higher' },
    mr: { name: 'Merge-ready recall', unit: '%', better: 'higher' },
    nmr: { name: 'Not-merge-ready recall', unit: '%', better: 'higher' },
    valid: { name: 'Valid output rate', unit: '%', better: 'higher' },
    predMr: { name: 'Predicted merge ready', unit: '%' },
    predNmr: { name: 'Predicted not merge ready', unit: '%' },
    uncertain: { name: 'Uncertain', unit: '%' },
    invalid: { name: 'Invalid', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(board.feed, '95bb136b7f921d7f6564ac638c4370b58e266d875a928c63aded409c3795a55a', rows);
  },
};
export default board;
