// Printed percentages, in chart order. The Muse Wonder model card also gives these scores on page 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Muse Wonder',
    score: 85.6,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  },
  {
    model: 'Muse Wonder Full',
    score: 85.5,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  },
  {
    model: 'Claude Opus 5.5',
    score: 81.5,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  },
  {
    model: 'GPT-6 Astra',
    score: 81.4,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  },
  {
    model: 'Claude Fable 5.1',
    score: 79.0,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  },
];
const board: Leaderboard = {
  benchmark: 'memorybench-meta',
  static: 'paper',
  host: 'Meta',
  url: 'https://research.meta.ai/blog/muse-wonder',
  feed: 'https://research.meta.ai/articles/introducing-muse-wonder/images/memorybench-light-v2.webp',
  terms: 'Meta publishes this comparison chart in its model announcement.',
  headline:
    'Meta reports the percentage score from weighted rubrics on its internal MemoryBench. All five models use maximum reasoning effort.',
  async fetch() {
    return chartRows(board.feed, '81d61f70ee95bf966482ec45105b7982c987b2bcea411c0350feef90d086eb96', rows);
  },
};
export default board;
