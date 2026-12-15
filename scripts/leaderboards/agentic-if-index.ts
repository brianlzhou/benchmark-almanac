// Agentic IF Index row in the Muse Spark 1.3 scorecard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Muse Spark 1.3',
    score: 57.8,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-1-3/benchmarks/benchmark-scorecard-v6.webp',
  },
  {
    model: 'Muse Spark 1.2',
    score: 46.2,
    setting: 'xhigh',
    link: 'https://research.meta.ai/articles/introducing-muse-1-3/benchmarks/benchmark-scorecard-v6.webp',
  },
  {
    model: 'GPT-5.6 Sol',
    score: 60.5,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-1-3/benchmarks/benchmark-scorecard-v6.webp',
  },
  {
    model: 'Claude Opus 5',
    score: 59.1,
    setting: 'max',
    link: 'https://research.meta.ai/articles/introducing-muse-1-3/benchmarks/benchmark-scorecard-v6.webp',
  },
];
const board: Leaderboard = {
  benchmark: 'agentic-if-index',
  static: 'paper',
  host: 'Meta',
  url: 'https://research.meta.ai/blog/introducing-muse-spark-1-3',
  feed: 'https://research.meta.ai/articles/introducing-muse-1-3/benchmarks/benchmark-scorecard-v6.webp',
  terms: 'Meta publishes this comparison chart in its model announcement.',
  headline:
    'Meta combines internal tests of instruction following in agentic workflows. The scorecard reports index points. Reasoning effort varies by model.',
  async fetch() {
    return chartRows(board.feed, 'f3ebe2a54d79082c9b5cfacfade4fda6f809ade61e86218fe74045fd76cce92a', rows);
  },
};
export default board;
