import type { Leaderboard } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

// Kimi K2.5 launch, Office Productivity. Use direct wins for each side. The prose gives differences.
const feed = 'https://kimi-img.kimi.ai/pub/slides/kimi-fs/weaver/assets/d37ffe01e04fbb8833e732cfa055e611.webp';
const board: Leaderboard = {
  benchmark: 'general-agent-benchmark-moonshot', static: 'paper', url: 'https://www.kimi.com/en/blog/kimi-k2-5', feed,
  terms: 'Moonshot AI publishes this comparison chart in its public Kimi K2.5 release.',
  headline: 'Share of General-Agent Bench comparisons in which the model beat the other model outright.',
  stats: {
    tie: { name: 'Tie or comparable', unit: '%' },
    loss: { name: 'Other model better', unit: '%', better: 'lower' },
  },
  fetch: () => checkedImageRows(feed, '459ab5394d4033392b8b35421f91f5b1d38ccc428262c8615d353579c14b7757', [
    { model: 'Kimi K2.5', setting: 'vs Kimi K2 Thinking', score: 39.0, metrics: { tie: 46.3, loss: 14.7 } },
    { model: 'Kimi K2 Thinking', setting: 'vs Kimi K2.5', score: 14.7, metrics: { tie: 46.3, loss: 39.0 } },
  ]),
};
export default board;
