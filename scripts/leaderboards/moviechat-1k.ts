import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 6 Table 3, MovieChat-1K test set, both Accuracy columns.
const rows: PaperComponents[] = [
  {
    model: 'Video Chat',
    metrics: { frames: 32, breakpoint: 46.1, gScore: 3.0, bScore: 2.29, global: 57.8 },
    setting: 'Table 3 · 32 frames',
  },
  {
    model: 'Video LLaMA',
    metrics: { frames: 32, breakpoint: 39.1, gScore: 2.67, bScore: 2.04, global: 51.7 },
    setting: 'Table 3 · 32 frames',
  },
  {
    model: 'Video-ChatGPT',
    metrics: { frames: 100, breakpoint: 48.0, gScore: 2.55, bScore: 2.45, global: 47.6 },
    setting: 'Table 3 · 100 frames',
  },
  {
    model: 'MovieChat',
    metrics: { frames: 2048, breakpoint: 48.3, gScore: 3.23, bScore: 2.57, global: 62.3 },
    setting: 'Table 3 · 2048 frames',
  },
];

const board: Leaderboard = {
  benchmark: 'moviechat-1k',
  url: 'https://arxiv.org/abs/2307.16449',
  feed: 'https://arxiv.org/pdf/2307.16449',
  terms: 'Results from arXiv:2307.16449.',
  static: 'paper',
  headline:
    'We average Global Mode and Breakpoint Mode test accuracy from Table 3, giving each question set equal weight.',
  parts: {
    global: { name: 'Global Mode', unit: '%', better: 'higher' },
    breakpoint: { name: 'Breakpoint Mode', unit: '%', better: 'higher' },
  },
  stats: {
    gScore: { name: 'Global Mode · Score', unit: 'score', better: 'higher' },
    bScore: { name: 'Breakpoint Mode · Score', unit: 'score', better: 'higher' },
    frames: { name: 'Frames', unit: 'count' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '63878c92b2ba2ede5e2756955a5d3a38c078534fc05f57895aa54e60181904f7',
      completePaperScores(rows, { kind: 'mean', keys: ['global', 'breakpoint'] }),
    );
  },
};
export default board;
