// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'mBART', score: 2.5, setting: 'Translate-test (M2M-124)', trials: 5, metrics: { es: 2.38, ja: 3.07, ru: 2.04 } },
  { model: 'mBART', score: 2.91, setting: 'Translate-train (M2M-124)', trials: 5, metrics: { es: 2.64, ja: 3.45, ru: 2.65 } },
  { model: 'mBART', score: 2.2, setting: 'Zero-shot', trials: 5, metrics: { es: 2.49, ja: 1.83, ru: 2.28 } },
  { model: 'TranX', score: 6.31, setting: 'Translate-test (M2M-124)', trials: 5, metrics: { es: 2.46, ja: 8.34, ru: 8.12 } },
  { model: 'TranX', score: 4.86, setting: 'Translate-train (M2M-124)', trials: 5, metrics: { es: 2.44, ja: 6.11, ru: 6.02 } },
  { model: 'TAE', score: 7.28, setting: 'Translate-test (M2M-124)', trials: 5, metrics: { es: 2.39, ja: 9.9, ru: 9.56 } },
];
const board: Leaderboard = {
  headline:
    'Table 1 reports the average BLEU-4 across Spanish, Japanese and Russian over five random seeds. English is a separate reference.',
  parts: {
    es: { name: 'Spanish', unit: 'score', better: 'higher' },
    ja: { name: 'Japanese', unit: 'score', better: 'higher' },
    ru: { name: 'Russian', unit: 'score', better: 'higher' },
  },
  benchmark: 'mconala',
  terms: 'Results from Table 1 (p. 4) of arXiv:2203.08388.',
  url: 'https://arxiv.org/abs/2203.08388',
  feed: 'https://arxiv.org/pdf/2203.08388',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'f03a84adb41f8b77be887f96093c03df3b2a5929f179e0672f5d904097a23bf5', rows);
  },
};
export default board;
