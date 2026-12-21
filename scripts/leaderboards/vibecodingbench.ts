// The dashboard data matches the stored scores and carries source: "mock".
// Keep the snapshot and its column definitions for audit. Resuming imports
// requires a reviewed source of measured results and a new eligibility check.
import type { Leaderboard } from './types.ts';

const PAGE = 'https://benchmark.altllm.ai/';

const board: Leaderboard = {
  benchmark: 'vibecodingbench',
  url: PAGE,
  feed: `${PAGE} (embedded leaderboard in Vite bundle)`,
  costPer: 'run',
  terms: 'Published publicly on benchmark.altllm.ai with no robots.txt restrictions alongside alt-research/vibe-coding-benchmark-public.',
  stats: {
    passRate: { name: 'Pass rate', unit: '%', better: 'higher', note: 'Share of 180 tasks passing all checks.' },
    functional: { name: 'Functional score', unit: 'score', better: 'higher' },
    visual: { name: 'Visual polish', unit: 'score', better: 'higher' },
    quality: { name: 'Code quality', unit: 'score', better: 'higher' },
    security: { name: 'Security score', unit: 'score', better: 'higher' },
    costScore: { name: 'Cost efficiency score', unit: 'score', better: 'higher' },
    speedScore: { name: 'Speed score', unit: 'score', better: 'higher' },
    avgTimeMs: { name: 'Average time per task', unit: 'ms', better: 'lower' },
    totalTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch() {
    throw new Error('VibeCodingBench dashboard labels these results as mock. Review measured results before resuming imports.');
  },
};

export default board;
