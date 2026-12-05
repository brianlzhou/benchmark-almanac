import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';
const feed = 'https://arxiv.org/html/2112.09332';
export default {
  benchmark: 'webgpt', url: feed, feed, static: 'paper', terms: PAPER_TERMS,
  headline: 'Human preference against human demonstrations for the best WebGPT system. Preference against Reddit answers is a separate measure.',
  stats: { reddit: { name: 'Preference against Reddit answers', unit: '%', better: 'higher' } },
  async fetch() {
    const body = text(await paperHtml(feed));
    const result = body.match(/preferred by humans\s+(\d+(?:\.\d+)?)%\s+of the time to those of our human demonstrators,\s+and\s+(\d+(?:\.\d+)?)%/);
    if (!result || !body.includes('best-of-64')) throw new Error('WebGPT abstract results or sampling setup changed');
    return [{ model: 'WebGPT 175B', setting: 'Behavior cloning, best-of-64 rejection sampling', score: Number(result[1]), metrics: { reddit: Number(result[2]) } }];
  },
} satisfies Leaderboard;
