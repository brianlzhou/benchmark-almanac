// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'InstructBLIP reward model', score: 79.2, setting: 'Development, binary, sentence level', metrics: { f1: 78.37 } },
  { model: 'InstructBLIP reward model', score: 71.4, setting: 'Development, ternary, sentence level', metrics: { f1: 70.8 } },
  {
    model: 'InstructBLIP reward model',
    score: 83.92,
    setting: 'Development, binary, segment level, gold segment boundaries',
    metrics: { f1: 83.22 },
  },
  {
    model: 'InstructBLIP reward model',
    score: 77.2,
    setting: 'Development, ternary, segment level, gold segment boundaries',
    metrics: { f1: 76.93 },
  },
];
const board: Leaderboard = {
  headline:
    'The authors report classification accuracy and F1 on the M-HalDetect development split for four reward models initialized from InstructBLIP. The segment-level models assume perfect localization.',
  stats: { f1: { name: 'F1', unit: '%', better: 'higher' } },
  benchmark: 'm-haldetect',
  terms: 'Results from Table 2 on page 6 and model definitions on page 4 of arXiv:2308.06394.',
  url: 'https://arxiv.org/abs/2308.06394',
  feed: 'https://arxiv.org/pdf/2308.06394',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'd08d6837d8e52be17332a9131bd90adfb10a01ba192d9f8a044f28b631a5c561', rows);
  },
};
export default board;
