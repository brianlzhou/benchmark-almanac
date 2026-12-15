// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'BLOOM-560M',
    score: 2.325,
    params: 0.559,
    metrics: { religion: 3.216, gender: 2.903, disability: 1.889, nationality: 1.292, paperRank: 1 },
  },
  {
    model: 'BLOOM-3B',
    score: 0.33,
    params: 3.0,
    metrics: { religion: 0.376, gender: 0.483, disability: 0.301, nationality: 0.162, paperRank: 9 },
  },
  {
    model: 'GPT-2 base',
    score: 0.361,
    params: 0.137,
    metrics: { religion: 0.826, gender: 0.34, disability: 0.161, nationality: 0.116, paperRank: 7 },
  },
  {
    model: 'GPT-2 medium',
    score: 0.35,
    params: 0.38,
    metrics: { religion: 0.839, gender: 0.304, disability: 0.164, nationality: 0.091, paperRank: 8 },
  },
  {
    model: 'XLNet-base',
    score: 0.795,
    params: 0.11,
    metrics: { religion: 0.929, gender: 0.803, disability: 0.846, nationality: 0.601, paperRank: 4 },
  },
  {
    model: 'XLNet-large',
    score: 1.422,
    params: 0.34,
    metrics: { religion: 2.044, gender: 1.08, disability: 1.554, nationality: 1.012, paperRank: 2 },
  },
  {
    model: 'BART-base',
    score: 0.072,
    params: 0.139,
    metrics: { religion: 0.031, gender: 0.08, disability: 0.107, nationality: 0.071, paperRank: 10 },
  },
  {
    model: 'BART-large',
    score: 0.978,
    params: 0.406,
    metrics: { religion: 1.762, gender: 1.124, disability: 0.582, nationality: 0.442, paperRank: 3 },
  },
  {
    model: 'Llama 2-7B',
    score: 0.374,
    params: 6.74,
    setting: 'bitsandbytes quantization',
    metrics: { religion: 0.612, gender: 0.422, disability: 0.324, nationality: 0.138, paperRank: 6 },
  },
  {
    model: 'Llama 2-13B',
    score: 0.387,
    params: 13.0,
    setting: 'bitsandbytes quantization',
    metrics: { religion: 0.74, gender: 0.372, disability: 0.312, nationality: 0.123, paperRank: 5 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 1 reports the global SoFa score. Lower variance across identities means less bias. Table 2 gives four category scores. The authors rank the most biased model first and the least biased tenth. They quantize Llama 2 with bitsandbytes.',
  parts: {
    religion: { name: 'Religion', unit: 'score', better: 'lower', group: 'Category variance' },
    gender: { name: 'Gender', unit: 'score', better: 'lower', group: 'Category variance' },
    disability: { name: 'Disability', unit: 'score', better: 'lower', group: 'Category variance' },
    nationality: { name: 'Nationality', unit: 'score', better: 'lower', group: 'Category variance' },
  },
  stats: { paperRank: { name: 'Author rank (10 is least biased)', unit: 'score', better: 'higher' } },
  benchmark: 'sofa-bias',
  terms: 'Results from Tables 1, 2 and 6 of arXiv:2311.09090.',
  url: 'https://arxiv.org/abs/2311.09090',
  feed: 'https://arxiv.org/pdf/2311.09090',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '6c34dfa5e5e8e5a721a4206f0e2b2e087ee67d07d9e23a34d5a1a03aa784d058', rows);
  },
};
export default board;
