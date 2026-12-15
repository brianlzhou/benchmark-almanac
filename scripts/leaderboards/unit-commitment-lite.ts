import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/JWilksBooth/unit-commitment-lite/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'unit-commitment-lite', static: 'paper', url: 'https://github.com/JWilksBooth/unit-commitment-lite#baseline', feed,
  terms: 'The author publishes the evaluation protocol and baseline in the public README.',
  headline: 'Mean reward under the v0.1.0 baseline protocol, with 50 generated examples and one rollout per example.',
  stats: {
    format: { name: 'Format', unit: 'score', better: 'higher' },
    feasibility: { name: 'Feasibility', unit: 'score', better: 'higher' },
    optimality: { name: 'Optimality', unit: 'score', better: 'higher' },
    truncated: { name: 'Truncated responses', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const section = md.split(/^## Baseline\s*$/m)[1]?.split(/^## /m)[0] ?? '';
    const [head, reward, format, feasibility, optimality, trunc] = markdownTables(section)[0] ?? [];
    const truncation = /^(\d+) \/ 50 \(mean output (\d+\.\d+)k tokens\)$/.exec(trunc?.[1] ?? '');
    if (head?.join('|') !== 'Metric|Haiku 4.5' || !truncation || trunc[0] !== 'Truncated' ||
        !md.includes('v0.1.0') || !section.includes('50 examples, 1 rollout each') ||
        !md.includes('-n 50 -r 1 --max-tokens 16000')) throw new Error('Unit Commitment protocol changed');
    function value(row: string[], key: string) {
      if (row?.[0] !== key || !/^(?:0\.\d+|1\.0+)$/.test(row[1])) throw new Error('Invalid ' + key);
      return Number(row[1]);
    }
    return [{ model: 'Haiku 4.5', score: value(reward, 'Mean reward'), trials: 1, tokens: +truncation[2] * 1000,
      setting: 'v0.1.0, 50 examples, max tokens 16000', harness: 'vf-eval',
      metrics: { format: value(format, 'Format'), feasibility: value(feasibility, 'Feasibility'),
        optimality: value(optimality, 'Optimality'), truncated: +truncation[1] } }];
  },
};
export default board;
