// Cohere m-tau-bench: Multilingual Agents bar chart in the Command A Reasoning launch blog post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://cohere.com/blog/command-a-reasoning';
const IMAGE = 'https://cdn.sanity.io/images/rjtqmwfu/web3-prod/3b73ac4ad82f3365e108105fc87a2136fb212b12-2400x1480.png';
const SHA256 = 'd24ea5eb148ec0d80966b93bea0d3540bca321ba53161d3a261a2bcba883145d';

const board: Leaderboard = {
  benchmark: 'm-tau-bench-cohere',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (m-tau-bench bars, transcribed 2026-12-10)`,
  terms: 'Public Cohere release blog chart. Benchmark Almanac credits Cohere and links the source.',
  aliases: {
    'R1-05-28': 'deepseek-r1-may-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Command A Reasoning', score: 46.5, trials: 10 },
      { model: 'R1-05-28', score: 44.2, trials: 10 },
      { model: 'gpt-oss-120b', score: 42.7, trials: 10 },
      { model: 'Magistral Medium', score: 23.4, trials: 10 },
    ]);
  },
};

export default board;
