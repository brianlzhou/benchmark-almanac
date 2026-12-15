import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section 5.4, PDF page 9, lines 4–20. Equation 5 on page 4. Figure 6 on page 8 identifies the model comparison.
const rows: LeaderboardRow[] = [
  {
    model: 'AI Bazaar',
    metrics: {},
    score: 0.79,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1 · Qwen 3.5 9B with REINFORCE++',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 9,
  },
  {
    model: 'Hermes 3 405B',
    metrics: {},
    score: 0.72,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 405,
    open: true,
  },
  {
    model: 'Claude Sonnet 4.6',
    metrics: {},
    score: 0.6,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    open: false,
  },
  {
    model: 'GPT 5.4',
    metrics: {},
    score: 0.38,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    open: false,
  },
  {
    model: 'Qwen 3.5 9B',
    metrics: {},
    score: 0.47,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 9,
    open: true,
  },
  {
    model: 'Mistral 7B (snapshot unspecified)',
    metrics: {},
    score: 0.57,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 7,
    open: true,
  },
  {
    model: 'Gemma 3 27B',
    metrics: {},
    score: 0.35,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 27,
    open: true,
  },
  {
    model: 'Hermes 4 405B',
    metrics: {},
    score: 0.18,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 405,
    open: true,
  },
  {
    model: 'Llama 3.2 3B',
    metrics: {},
    score: 0.28,
    setting: 'Hard markets · k ≤ 3 and dlc ≥ 1',
    link: 'https://arxiv.org/pdf/2605.17698#page=9',
    params: 3,
    open: true,
  },
];

const board: Leaderboard = {
  benchmark: 'agent-bazaar',
  url: 'https://arxiv.org/abs/2605.17698',
  feed: 'https://arxiv.org/pdf/2605.17698',
  terms: 'Results from arXiv:2605.17698.',
  static: 'paper',
  headline:
    'The paper reports the Economic Alignment Score across both hard markets, normalized against the best component results in the 20-model comparison.',
  async fetch() {
    return paperChartRows(board.feed, 'fa6223bc3083033be072bc4f75339d1c3139e1bf1f80447245e490ab3f3d4493', rows);
  },
};
export default board;
