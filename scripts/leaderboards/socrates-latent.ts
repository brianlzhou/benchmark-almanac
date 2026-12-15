// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Claude 3.5 Sonnet (snapshot unspecified)',
    score: 8.4,
    setting: 'Latent',
    metrics: { successes: 434, country: 82.6, year: 6.7 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 7.6,
    setting: 'Latent',
    metrics: { successes: 438, country: 84.5, year: 5.7, cot: 92.8 },
  },
  { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 6.1, setting: 'Internal step-by-step reasoning hint' },
];
const board: Leaderboard = {
  headline:
    'The authors report exact overall latent composability for two of 41 models in the text. The appendix reports one additional internal reasoning setting.',
  parts: {
    country: { name: 'Country', unit: '%', better: 'higher', group: 'Bridge entity' },
    year: { name: 'Year', unit: '%', better: 'higher', group: 'Bridge entity' },
  },
  stats: {
    successes: { name: 'Successful latent compositions', unit: 'count' },
    cot: { name: 'Explicit chain-of-thought composability', unit: '%', better: 'higher' },
  },
  benchmark: 'socrates-latent',
  terms:
    'Results from Section 6.2 and the internal reasoning discussion in the appendix of arXiv:2411.16679. The paper lists CC BY 4.0.',
  url: 'https://arxiv.org/abs/2411.16679',
  feed: 'https://arxiv.org/html/2411.16679',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'adb9b3f0f911813ce1c726be7b65404001112ab506c6cf0af2898510e72e012b', rows);
  },
};
export default board;
