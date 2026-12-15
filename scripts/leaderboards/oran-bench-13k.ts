import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section V names the instruction-tuned models without specifying snapshots.
// Table I uses fractions. Figure 4 prints percentages to two decimal places.
const rows: LeaderboardRow[] = [
  {model: 'Gemini 1.5 (variant unspecified)', score: 68.0, metrics: {macro: 68.3, easy: 73.55, intermediate: 69.32, difficult: 61.97}},
  {model: 'ChatGPT-3.5 (snapshot unspecified)', score: 63.0, metrics: {macro: 64.2, easy: 71.53, intermediate: 64.13, difficult: 56.82}},
  {model: 'Mistral-7B-Instruct (version unspecified)', params: 7, score: 58.9, metrics: {macro: 61.0, easy: 65.47, intermediate: 57.86, difficult: 59.69}},
  {model: 'Mistral-7B-Instruct (version unspecified)', params: 7, harness: 'ORANSight', score: 77.6, metrics: {macro: 78.4, easy: 80.32, intermediate: 77.12, difficult: 77.85}},
];
const board: Leaderboard = {
  benchmark:'oran-bench-13k',
  static:'paper',
  url:'https://arxiv.org/abs/2407.06245',
  feed:'https://arxiv.org/pdf/2407.06245',
  terms:'The authors report these results in Table I and Figure 4 on page 4 of arXiv:2407.06245.',
  headline:'Weighted accuracy counts each question equally. The paper also gives macro accuracy across the three difficulty levels.',
  harnesses:'system',
  parts:{ easy: 'Easy', intermediate: 'Intermediate', difficult: 'Difficult' },
  stats:{ macro: {name:'Macro accuracy',unit:'%',better:'higher'} },
  async fetch() {
    return paperChartRows(board.feed, '311295d876feae71aa84c6c7702d9daa2781242548b65506d077eb06005c0010', rows);
  },
};
export default board;
