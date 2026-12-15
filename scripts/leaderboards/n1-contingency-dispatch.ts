// Both Haiku runs cover the 50 generated instances. The author excludes Opus runs with API errors.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const board: Leaderboard = {
  benchmark: 'n1-contingency-dispatch',
  url: 'https://github.com/JWilksBooth/n1-contingency-dispatch#baseline',
  feed: 'https://raw.githubusercontent.com/JWilksBooth/n1-contingency-dispatch/HEAD/README.md',
  terms: 'JWilksBooth publishes the N-1 baseline table and notes on both completed runs in the public README.',
  headline: 'Mean reward across 50 generated N-1 dispatch problems. The author reports two runs with different token limits.',
  stats: {
    format: { name: 'Format reward', unit: 'score', better: 'higher' },
    optimality: { name: 'Optimality reward', unit: 'score', better: 'higher', note: 'Requires full N-1 security.' },
    errors: { name: 'Errors', unit: 'count', better: 'lower' },
    truncations: { name: 'Truncations', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await fetchText(this.feed);
    const section = text.split(/^## Baseline\s*$/m)[1]?.split(/^## /m)[0] ?? '';
    if (!section.includes('Haiku 4.5, 50 examples, 1 rollout each') ||
        !text.includes('vf-eval n1-contingency-dispatch -p anthropic -m <model> -n 50 -r 1 --max-tokens 16000')) {
      throw new Error('Changed N-1 protocol');
    }
    const [table] = markdownTables(section);
    const clean = section.match(/two clean 50-rollout Haiku runs exist — ([\d.]+) and ([\d.]+) —/);
    if (table?.[0]?.join('|') !== 'Metric|Haiku 4.5' || table.length !== 5 ||
        table[1][0] !== 'Mean reward' || table[2][0] !== 'Format' ||
        table[3][0] !== 'Optimality (hard-gated on full N-1 security)' ||
        table[4].join('|') !== 'Errors / truncations|0 / 0' || !clean || clean[1] !== table[1][1] ||
        !section.includes('the run matching the published 16k-token eval line')) throw new Error('Changed N-1 baseline');
    const quantities = [clean[1], clean[2], table[2][1], table[3][1]];
    if (!quantities.every(x => /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(x))) throw new Error('Invalid N-1 reward');
    const [score, other, format, optimality] = quantities.map(Number);
    const run = { model: table[0][1], harness: 'vf-eval', trials: 1 };
    return [
      { ...run, score, setting: '50 examples, 16000 max tokens', metrics: { format, optimality, errors: 0, truncations: 0 } },
      { ...run, score: other, setting: '50 examples, alternate token limit unspecified' },
    ];
  },
};
export default board;
