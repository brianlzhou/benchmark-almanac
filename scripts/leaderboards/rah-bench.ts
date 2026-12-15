// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'mPLUG-Owl (Vicuna-7B)', score: 69.3, metrics: { category: 81.2, attribute: 93.6, relation: 86.4 } },
  {
    model: 'mPLUG-Owl (Vicuna-7B) with RAI-30k tuning',
    score: 71.6,
    metrics: { category: 70.6, attribute: 80.6, relation: 76.2 },
  },
  { model: 'InstructBLIP (Vicuna-7B)', score: 89.1, metrics: { category: 9.2, attribute: 12.0, relation: 32.2 } },
  {
    model: 'InstructBLIP (Vicuna-7B) with RAI-30k tuning',
    score: 89.6,
    metrics: { category: 5.4, attribute: 5.8, relation: 23.4 },
  },
  {
    model: 'InstructBLIP (Vicuna-13B, paper variant)',
    score: 84.7,
    metrics: { category: 20.2, attribute: 35.8, relation: 46.8 },
  },
  {
    model: 'InstructBLIP (Vicuna-13B, paper variant) with RAI-30k tuning',
    score: 88.7,
    metrics: { category: 5.2, attribute: 4.8, relation: 22.4 },
  },
  { model: 'LLaVA (Llama2-7B)', score: 73.3, metrics: { category: 66.2, attribute: 65.6, relation: 61.8 } },
  {
    model: 'LLaVA (Llama2-7B) with RAI-30k tuning',
    score: 71.4,
    metrics: { category: 31.4, attribute: 28.0, relation: 24.4 },
  },
  { model: 'LLaVA (Llama2-13B)', score: 71.8, metrics: { category: 69.0, attribute: 83.6, relation: 77.6 } },
  {
    model: 'LLaVA (Llama2-13B) with RAI-30k tuning',
    score: 80.2,
    metrics: { category: 24.0, attribute: 21.6, relation: 28.4 },
  },
];
const board: Leaderboard = {
  headline:
    'The last column of Table 1 reports F1 for RAH-Bench. Higher F1 is better. The three false positive rates measure errors by category, attribute and relation. Lower rates are better.',
  parts: {
    category: { name: 'Wrong category', unit: '%', better: 'lower', group: 'False positive rate' },
    attribute: { name: 'Wrong attribute', unit: '%', better: 'lower', group: 'False positive rate' },
    relation: { name: 'Wrong relation', unit: '%', better: 'lower', group: 'False positive rate' },
  },
  benchmark: 'rah-bench',
  terms: 'Results from Table 1 of arXiv:2311.16479.',
  url: 'https://arxiv.org/abs/2311.16479',
  feed: 'https://arxiv.org/pdf/2311.16479',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'b42b1217d2c20eb31cc3934c4f180f6ab47a8e1cc709e065a0cdc650d92c4678', rows);
  },
};
export default board;
