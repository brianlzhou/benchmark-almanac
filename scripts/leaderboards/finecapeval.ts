// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'CLIP-Res50 Transformer',
    score: 13.5,
    setting: 'MLE',
    metrics: { background: 11.6, objects: 13.0, relations: 19.8 },
  },
  {
    model: 'CLIP-Res50 Transformer',
    score: 12.8,
    setting: 'CIDEr',
    metrics: { background: 13.1, objects: 23.1, relations: 22.4 },
  },
  {
    model: 'CLIP-Res50 Transformer',
    score: 13.9,
    setting: 'CLIP-S',
    metrics: { background: 20.8, objects: 26.4, relations: 24.9 },
  },
  {
    model: 'CLIP-Res50 Transformer',
    score: 13.0,
    setting: 'CIDEr+CLIP-S',
    metrics: { background: 13.0, objects: 23.4, relations: 21.7 },
  },
  {
    model: 'CLIP-Res50 Transformer',
    score: 19.3,
    setting: 'CLIP-S+Grammar',
    metrics: { background: 21.8, objects: 25.5, relations: 27.5 },
  },
];
const board: Leaderboard = {
  headline:
    'The Overall column gives CIDEr for detailed captions on all 1,000 FineCapEval images. The other three criteria use word recall in percent. The authors compare training objectives for the same CLIP-Res50 Transformer with beam size five.',
  stats: {
    background: { name: 'Background word recall', unit: '%', better: 'higher' },
    objects: { name: 'Object word recall', unit: '%', better: 'higher' },
    relations: { name: 'Relation word recall', unit: '%', better: 'higher' },
  },
  benchmark: 'finecapeval',
  terms: 'Results from Table 2 of arXiv:2205.13115.',
  url: 'https://arxiv.org/abs/2205.13115',
  feed: 'https://arxiv.org/pdf/2205.13115',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '203d098976e77ec520c6e3022b550d569179a626017de6efeba8127985fafbd6', rows);
  },
};
export default board;
