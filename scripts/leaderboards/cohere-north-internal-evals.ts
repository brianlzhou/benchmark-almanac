// Cohere North internal evals: Agentic QA, Data Analysis and Memory Usage Quality bar chart in the Command A+ blog post.
// Values verified in two visual passes on 2026-12-10 and guarded by SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://cohere.com/blog/command-a-plus';
const IMAGE = 'https://cdn.sanity.io/images/rjtqmwfu/web3-prod/7a4893073821656b1e49879b7e8c731b740ea507-3140x1720.png';
const SHA256 = '766600791b1140b4aa68b6610b80f7b7b37c3353cf435b59c3dd227ee8bb6b32';

const board: Leaderboard = {
  benchmark: 'cohere-north-internal-evals',
  static: 'paper',
  url: PAGE,
  feed: `${IMAGE} (North internal evals chart, transcribed 2026-12-10)`,
  headline: 'Plain mean across Agentic Question Answering, Data Analysis and Memory Usage Quality.',
  terms: 'Public Cohere release blog chart. Benchmark Almanac credits Cohere and links the source.',
  parts: {
    agenticQa: 'Agentic Question Answering',
    dataAnalysis: 'Data Analysis',
    memoryUsageQuality: 'Memory Usage Quality',
  },
  measures: {
    agenticQa: 'agentic-qa',
    dataAnalysis: 'data-analysis',
    memoryUsageQuality: 'memory-usage-quality',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(IMAGE, SHA256, [
      { model: 'Command A+', score: 54.67, metrics: { agenticQa: 65, dataAnalysis: 45, memoryUsageQuality: 54 } },
      { model: 'Command A Reasoning', score: 32.33, metrics: { agenticQa: 45, dataAnalysis: 13, memoryUsageQuality: 39 } },
    ]);
  },
};

export default board;
