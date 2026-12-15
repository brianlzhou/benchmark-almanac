import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2, page 9. Figure 4(a), Section 5 and the discussion of Gemini models.
const rows: LeaderboardRow[] = [
  {
    model: 'Claude 3.7 Sonnet',
    metrics: { asym: 33.3, boundary: 4.2, integrals: 61.5, ode: 28.6, pde: 1.7, other: 16.7, wkb: 24.0 },
    score: 11.8,
  },
  {
    model: 'DeepSeek V3 (snapshot unspecified)',
    metrics: { asym: 0.0, boundary: 22.5, integrals: 46.2, ode: 42.9, pde: 6.7, other: 0.0, wkb: 18.2 },
    score: 18.9,
  },
  {
    model: 'Llama 4 Maverick',
    metrics: { asym: 0.0, boundary: 18.3, integrals: 76.9, ode: 28.6, pde: 3.3, other: 16.7, wkb: 11.5 },
    score: 16.7,
  },
  {
    model: 'GPT-4.1',
    metrics: { asym: 0.0, boundary: 1.4, integrals: 38.5, ode: 16.7, pde: 5.1, other: 0.0, wkb: 14.3 },
    score: 7.4,
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: { asym: 0.0, boundary: 0.0, integrals: 23.1, ode: 28.6, pde: 2.3, other: 0.0, wkb: 6.2 },
    score: 4.2,
  },
  {
    model: 'o1',
    metrics: { asym: 0.0, boundary: 47.3, integrals: 71.4, ode: 50.0, pde: 31.5, other: 50.0, wkb: 55.6 },
    score: 45.1,
  },
  {
    model: 'o3',
    metrics: { asym: 50.0, boundary: 64.8, integrals: 76.9, ode: 40.0, pde: 35.7, other: 16.7, wkb: 53.8 },
    score: 52.5,
  },
  {
    model: 'o3-mini',
    metrics: { asym: 0.0, boundary: 44.6, integrals: 78.6, ode: 40.0, pde: 37.8, other: 60.0, wkb: 50.0 },
    score: 46.0,
  },
  {
    model: 'o4-mini',
    metrics: { asym: 25.0, boundary: 53.6, integrals: 76.9, ode: 60.0, pde: 23.1, other: 50.0, wkb: 50.0 },
    score: 46.1,
  },
  {
    model: 'Gemini 2.0 Flash (snapshot unspecified)',
    metrics: { asym: 0.0, boundary: 1.3, integrals: 33.3, ode: 33.3, pde: 9.3, other: 0.0, wkb: 13.6 },
    score: 8.5,
  },
  {
    model: 'Gemini 2.5 Flash Thinking (snapshot unspecified)',
    metrics: { asym: 20.0, boundary: 77.8, integrals: 71.4, ode: 40.0, pde: 45.0, other: 16.7, wkb: 61.5 },
    score: 60.1,
  },
  {
    model: 'Gemini 2.5 Pro Preview (snapshot unspecified)',
    metrics: { asym: 25.0, boundary: 72.6, integrals: 78.6, ode: 14.3, pde: 44.3, other: 20.0, wkb: 60.0 },
    score: 57.7,
  },
];

const board: Leaderboard = {
  benchmark: 'hardmath2',
  url: 'https://arxiv.org/abs/2505.11774',
  feed: 'https://arxiv.org/pdf/2505.11774',
  terms: 'Results from arXiv:2505.11774.',
  static: 'paper',
  headline: 'Author-reported overall pass@1 on HARDMath2. The authors also report pass@1 for seven problem types.',
  parts: {
    asym: { name: 'Asymptotic series', unit: '%', better: 'higher' },
    boundary: { name: 'Boundary layers', unit: '%', better: 'higher' },
    integrals: { name: 'Integrals', unit: '%', better: 'higher' },
    ode: { name: 'Nonlinear ODE', unit: '%', better: 'higher' },
    pde: { name: 'Nonlinear PDE', unit: '%', better: 'higher' },
    other: { name: 'Other', unit: '%', better: 'higher' },
    wkb: { name: 'WKB', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(board.feed, '293c75df8738aa5752ec776a2f80cb3566bfa126993ee6575a6453ea669386d2', rows);
  },
};
export default board;
