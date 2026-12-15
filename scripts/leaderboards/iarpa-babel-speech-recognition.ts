import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Omnilingual ASR, arXiv:2511.09690, §5.7.1, Table 15, Babel column.
const rows: LeaderboardRow[] = [
  {
    model: 'OmniASR 1B CTC (corpus 0.0, language 0.0)',
    score: 27.55,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.0, language beta 0.0, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 0.25, language 0.5)',
    score: 25.05,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.25, language beta 0.5, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 0.5, language 0.5)',
    score: 25.71,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.5, language beta 0.5, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 0.75, language 0.5)',
    score: 27.01,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.75, language beta 0.5, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 0.5, language 0.25)',
    score: 25.41,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.5, language beta 0.25, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 0.5, language 0.75)',
    score: 25.85,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 0.5, language beta 0.75, 200,000 steps',
  },
  {
    model: 'OmniASR 1B CTC (corpus 1.0, language 1.0)',
    score: 28.72,
    metrics: {},
    params: 1,
    setting: 'Corpus beta 1.0, language beta 1.0, 200,000 steps',
  },
];

const board: Leaderboard = {
  benchmark: 'iarpa-babel-speech-recognition',
  url: 'https://arxiv.org/abs/2511.09690',
  feed: 'https://arxiv.org/html/2511.09690',
  terms: 'Results from arXiv:2511.09690.',
  static: 'paper',
  headline:
    'The authors report character error rate on the Babel development split. They train a 1B CTC model for 200,000 steps under each of seven sampling conditions.',
  async fetch() {
    return paperChartRows(board.feed, 'f9e505a34f80b32aebe3ad357fe094dde8247eecbbbe01aa40a33df9d3d07c97', rows);
  },
};
export default board;
