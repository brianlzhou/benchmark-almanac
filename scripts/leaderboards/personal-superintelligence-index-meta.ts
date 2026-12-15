// Printed percentages, in chart order. The Muse Wonder model card also gives these scores on page 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Muse Wonder Full',
    score: 59.1,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  },
  {
    model: 'Claude Opus 5.5',
    score: 55.2,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  },
  {
    model: 'GPT-6 Astra',
    score: 54.5,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  },
  {
    model: 'Muse Wonder',
    score: 54.3,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  },
  {
    model: 'Claude Fable 5.1',
    score: 49.9,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  },
];
const board: Leaderboard = {
  benchmark: 'personal-superintelligence-index-meta',
  static: 'paper',
  host: 'Meta',
  url: 'https://research.meta.ai/blog/muse-wonder',
  feed: 'https://research.meta.ai/articles/introducing-muse-wonder/images/personal-superintelligence-index-light-v2.webp',
  terms: 'Meta publishes this comparison chart in its model announcement.',
  headline:
    'Meta reports percentages for seven evaluations at maximum reasoning effort. The later Muse Ember comparison changes the set of evaluations.',
  async fetch() {
    return chartRows(board.feed, '39dabf7e9214a73a634871f1a28a5fc9c253c341600f9bee95f534795c90a262', rows);
  },
};
export default board;
