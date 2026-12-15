import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://www.kimi.com/en/blog/kimi-k3-1-pro';
const board: Leaderboard = {
  benchmark: 'internal-financial-research-moonshot', static: 'paper', url, feed: url,
  terms: 'Moonshot AI publishes the chart and both numeric labels in the public Kimi K3.1 Pro launch.',
  headline: 'Internal Financial Research points in the Kimi K3.1 Pro comparison with Kimi K3.',
  async fetch() {
    const html = await fetchText(url);
    const labels = [...html.matchAll(/alt="Internal Finance Benchmark: Kimi K3\.1 Pro versus K3 on ([^"]+)"/g)];
    const match = /Internal Financial Research \((\d+\.\d+) vs (\d+\.\d+)\)/.exec(labels[0]?.[1] ?? '');
    if (labels.length !== 1 || !match) throw new Error('Missing Internal Financial Research scores');
    return [{ model: 'Kimi K3.1 Pro', score: +match[1] }, { model: 'Kimi K3', score: +match[2] }];
  },
};
export default board;
