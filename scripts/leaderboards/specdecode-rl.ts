import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://raw.githubusercontent.com/semioz/specdecode-rl/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'specdecode-rl', static: 'paper', url: 'https://github.com/semioz/specdecode-rl#results', feed,
  terms: 'The SpecDecode RL author publishes the policy comparison in the public repository.',
  headline: 'Mean speedup over target-only decoding on all 10 held-out traces with Qwen3-8B as target and Qwen3-1.7B as draft.',
  stats: { spread: { name: 'Reported ± across three seeds', unit: 'speedup' } },
  async fetch() {
    const md = (await fetchText(feed)).replace(/[ \t]+/g, ' ');
    const tables = markdownTables(md).filter(t => t[0].join('|') === 'Policy|Speedup');
    if (tables.length !== 1 || !md.includes('10 held-out traces, with three seeds for learned policies') ||
        !md.includes('Target: Qwen/Qwen3-8B') || !md.includes('Draft: Qwen/Qwen3-1.7B') ||
        !md.includes('Output: 48 tokens') || !md.includes('Dtype: bfloat16')) throw new Error('SpecDecode RL protocol changed');
    // Only learned policies. Target-only, fixed k, the hindsight bound and the feature ablations are controls.
    return ['REINFORCE', 'Oracle imitation'].map(model => {
      const records = tables[0].slice(1).filter(r => r[0] === model);
      const match = /^(\d+\.\d+)× ± (\d+\.\d+)$/.exec(records[0]?.[1] ?? '');
      if (records.length !== 1 || !match) throw new Error('Missing policy speedup for ' + model);
      return { model, score: +match[1], trials: 3, setting: 'Qwen3-8B / Qwen3-1.7B, bfloat16, 48 output tokens',
        metrics: { spread: +match[2] } };
    });
  },
};
export default board;
