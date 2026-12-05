import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
const feed = 'https://decagon.ai/blog/duetbench-2';
export default {
  benchmark: 'duetbench-2', url: feed, feed, static: 'paper',
  terms: 'Decagon publicly reports this result in its September 9, 2026 research post.',
  headline: 'Pass rate on the harder AOP building and revision tasks. Production impact, durability, and simulation quality are separate measures.',
  async fetch() {
    const body = text(await fetchText(feed));
    const scores = [...body.matchAll(/Autopilot (?:achieved a|achieves an?)\s+(\d+(?:\.\d+)?)% pass rate/g)].map(m => Number(m[1]));
    if (!scores.length || new Set(scores).size !== 1) throw new Error('DuetBench-2 capability pass rate missing or ambiguous');
    return [{ model: 'Duet Autopilot', score: scores[0], date: '2026-09-09' }];
  },
} satisfies Leaderboard;
