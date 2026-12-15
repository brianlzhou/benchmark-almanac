import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// InsightVision v1, Tables 1, 2, 4 and 5. PDF pp. 3, 7 and 19. Sections 3 and 5.1 and Appendices D, E and G.
const rows: PaperComponents[] = [
  {
    model: 'InternVL2-Llama3-76B',
    metrics: { surface: 74.7, symbolic: 71.1, background: 75.4, firstThree: 73.7, implicit: 53.8 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 76.0,
    open: true,
  },
  {
    model: 'Qwen2-VL-72B-Instruct',
    metrics: { surface: 79.3, symbolic: 82.6, background: 81.6, firstThree: 81.2, implicit: 60.1 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 72.0,
    setting: 'Temperature 1.0, top-k 1',
    open: true,
  },
  {
    model: 'InternVL2-40B',
    metrics: { surface: 79.5, symbolic: 79.8, background: 80.7, firstThree: 80.0, implicit: 58.7 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 40.0,
    setting: 'Temperature 1.0, top-k 50',
    open: true,
  },
  {
    model: 'InternVL1.5-26B',
    metrics: { surface: 74.1, symbolic: 70.5, background: 74.4, firstThree: 73.0, implicit: 54.7 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 26.0,
    setting: 'Temperature 1.0, top-k 50',
    open: true,
  },
  {
    model: 'InternVL2-26B',
    metrics: { surface: 75.2, symbolic: 71.8, background: 73.9, firstThree: 73.6, implicit: 50.7 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 26.0,
    setting: 'Temperature 1.0, top-k 50',
    open: true,
  },
  {
    model: 'InternVL2-8B',
    metrics: { surface: 70.7, symbolic: 73.6, background: 73.7, firstThree: 72.7, implicit: 46.5 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 8.0,
    setting: 'Temperature 1.0, top-k 50',
    open: true,
  },
  {
    model: 'MiniCPM-V-2_6',
    metrics: { surface: 74.0, symbolic: 74.1, background: 79.2, firstThree: 75.8, implicit: 50.0 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 8.0,
    setting: 'Temperature 0.7, top-k 100',
    open: true,
  },
  {
    model: 'Qwen2-VL-7B-Instruct',
    metrics: { surface: 75.1, symbolic: 81.1, background: 79.3, firstThree: 78.5, implicit: 51.7 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 7.0,
    setting: 'Temperature 0.01, top-k 1',
    open: true,
  },
  {
    model: 'llava-onevision-qwen2-7b',
    metrics: { surface: 74.2, symbolic: 72.9, background: 76.2, firstThree: 74.4, implicit: 50.0 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 7.0,
    setting: 'Temperature 0.7, top-k 20',
    open: true,
  },
  {
    model: 'v2_deepseek-vl-7b-chat',
    metrics: { surface: 58.8, symbolic: 57.3, background: 65.6, firstThree: 60.6, implicit: 38.1 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 7.0,
    open: true,
  },
  {
    model: 'Qwen2-VL-2B-Instruct',
    metrics: { surface: 70.3, symbolic: 73.8, background: 74.5, firstThree: 72.9, implicit: 45.2 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 2.0,
    setting: 'Temperature 0.01, top-k 1',
    open: true,
  },
  {
    model: 'llava-onevision-qwen2-0.5b',
    metrics: { surface: 44.4, symbolic: 45.0, background: 33.3, firstThree: 40.9, implicit: 23.2 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 0.5,
    setting: 'Temperature 0.7, top-k 20',
    open: true,
  },
  {
    model: 'GPT4o (snapshot unspecified)',
    metrics: { surface: 82.0, symbolic: 80.8, background: 79.8, firstThree: 80.9, implicit: 59.3 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    open: false,
  },
  {
    model: 'InsightVision Qwen2-VL-7B (Ours)',
    metrics: { surface: 78.4, symbolic: 84.6, background: 83.9, firstThree: 82.3, implicit: 62.5 },
    link: 'https://arxiv.org/html/2502.15812#A7.T5',
    params: 7.0,
    setting: 'Multi-turn dialogue training',
  },
];

const board: Leaderboard = {
  benchmark: 'insightvision',
  url: 'https://arxiv.org/abs/2502.15812',
  feed: 'https://arxiv.org/html/2502.15812',
  terms: 'Results from arXiv:2502.15812.',
  static: 'paper',
  headline:
    'We average the four published task accuracies equally, giving each task one vote regardless of its question count. The paper’s Mean column covers only the first three tasks.',
  parts: {
    surface: { name: 'Surface-level content understanding', unit: '%', better: 'higher', group: 'Task' },
    symbolic: { name: 'Symbolic meaning interpretation', unit: '%', better: 'higher', group: 'Task' },
    background: { name: 'Background knowledge comprehension', unit: '%', better: 'higher', group: 'Task' },
    implicit: { name: 'Implicit meaning comprehension', unit: '%', better: 'higher', group: 'Task' },
    firstThree: {
      name: 'Mean of the first three tasks',
      unit: '%',
      better: 'higher',
      group: 'Published subtotal',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '5000f6d78d74c0c98b72c5d14d9cecb43ca7b37e26686b3c558e65afd81421fe',
      completePaperScores(rows, { kind: 'mean', keys: ['surface', 'symbolic', 'background', 'implicit'] }),
    );
  },
};
export default board;
