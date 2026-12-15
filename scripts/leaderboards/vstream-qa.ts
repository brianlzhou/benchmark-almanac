import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML #S1.T1, Table 1, RVS-Ego A and RVS-Movie A. §§4, 5.1–5.2. Compare #S5.T3.
const rows: PaperComponents[] = [
  {
    model: 'Video-ChatGPT',
    setting: 'Zero-shot real-time VideoQA · GPT-3.5 judge',
    link: 'https://arxiv.org/html/2406.08085#S1.T1',
    metrics: { ego: 51.0, egoScore: 3.7, movie: 51.7, movieScore: 3.3, vram: 16.62, frames: 100 },
  },
  {
    model: 'MovieChat',
    setting: 'Zero-shot real-time VideoQA · GPT-3.5 judge',
    link: 'https://arxiv.org/html/2406.08085#S1.T1',
    metrics: { ego: 50.7, egoScore: 3.4, movie: 36.0, movieScore: 2.3, vram: 16.9, frames: 1000 },
  },
  {
    model: 'Chat-UniVi',
    setting: 'Zero-shot real-time VideoQA · GPT-3.5 judge',
    link: 'https://arxiv.org/html/2406.08085#S1.T1',
    metrics: { ego: 51.2, egoScore: 3.8, movie: 51.8, movieScore: 3.3, vram: 77.56, frames: 1000 },
  },
  {
    model: 'LLaMA-VID',
    setting: 'Zero-shot real-time VideoQA · GPT-3.5 judge',
    link: 'https://arxiv.org/html/2406.08085#S1.T1',
    metrics: { ego: 53.4, egoScore: 3.9, movie: 48.6, movieScore: 3.3, vram: 33.64, frames: 1000 },
  },
  {
    model: 'Flash-VStream',
    setting: 'Zero-shot real-time VideoQA · GPT-3.5 judge',
    link: 'https://arxiv.org/html/2406.08085#S1.T1',
    metrics: { ego: 57.3, egoScore: 4.0, movie: 53.1, movieScore: 3.3, vram: 16.03, frames: 1000 },
  },
];

const board: Leaderboard = {
  benchmark: 'vstream-qa',
  url: 'https://arxiv.org/abs/2406.08085',
  feed: 'https://arxiv.org/html/2406.08085',
  terms: 'Results from arXiv:2406.08085.',
  static: 'paper',
  headline:
    'We average GPT-3.5–judged zero-shot accuracy equally across the real-time Ego and Movie streams, giving each source half the weight.',
  parts: {
    ego: { name: 'RVS-Ego', unit: '%', better: 'higher' },
    movie: { name: 'RVS-Movie', unit: '%', better: 'higher' },
  },
  stats: {
    egoScore: { name: 'RVS-Ego quality (0–5)', unit: 'score', better: 'higher' },
    movieScore: { name: 'RVS-Movie quality (0–5)', unit: 'score', better: 'higher' },
    vram: {
      name: 'VRAM on an A100',
      unit: 'gb',
      better: 'lower',
      note: 'The paper tests Video-ChatGPT at 100 frames and the other systems at 1,000 frames.',
    },
    frames: { name: 'Frames in the VRAM test', unit: 'count' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '376a944d0105bd3036dd84cb476d1461e9df9d348d3a8311a4aafa2e15d9bb02',
      completePaperScores(rows, { kind: 'mean', keys: ['ego', 'movie'] }),
    );
  },
};
export default board;
