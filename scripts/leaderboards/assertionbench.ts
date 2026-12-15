// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'LLaMa3-70B (variant unspecified)',
    score: 31,
    setting: '1-shot',
    params: 70,
    harness: 'GPT-3.5 syntax correction',
    models: ['LLaMa3-70B (variant unspecified)', 'GPT-3.5 (snapshot unspecified)'],
  },
  {
    model: 'LLaMa3-70B (variant unspecified)',
    score: 24,
    setting: '5-shot',
    params: 70,
    harness: 'GPT-3.5 syntax correction',
    models: ['LLaMa3-70B (variant unspecified)', 'GPT-3.5 (snapshot unspecified)'],
  },
];
const board: Leaderboard = {
  headline:
    'Observation 1 gives the percentage of generated assertions that pass formal verification across 100 designs. The authors used GPT-3.5 for syntax correction.',
  harnesses: 'system',
  benchmark: 'assertionbench',
  terms:
    'Results from Section 4, Observation 1 (p. 4) and Figure 3(d) (p. 5) of arXiv:2406.18627. The authors list CC BY-SA 4.0.',
  url: 'https://arxiv.org/abs/2406.18627',
  feed: 'https://arxiv.org/pdf/2406.18627',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '78e3dd73ca6d5deab3f44b7564c9f4b8835a00501d3cebb4b613aefb2bda87f6', rows);
  },
};
export default board;
