import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, count, markdownRows, numberIn, percentage, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://raw.githubusercontent.com/GalenChen320/algoeng/main/README.md';

export function algoEngRows(text: string) {
  requireSummary(text.includes('Results on 51 tasks') && text.includes('153 attempts') &&
    text.includes('three independent attempts') && text.includes('mean API cost per attempt'), 'AlgoEng scope');
  const table = markdownRows(text, ['Model', 'Effort', 'Speedup [95% CI]', 'Pass', '≥2×', '≥10×', 'Mean', 'Every', 'USD']);
  return checked(table.map(([model, setting, speed, p, t, h, m, e, price]) => {
    const ci = speed.match(/^([\d.]+)× \[([\d.]+), ([\d.]+)\]$/);
    requireSummary(ci, 'Bootstrap interval');
    const [score, low, high] = ci.slice(1).map((v) => numberIn(v, 1, Infinity));
    const pass = percentage(p), twice = percentage(t), tenfold = percentage(h);
    const mean = count(m, 51), every = count(e, 51);
    requireSummary(low <= score && score <= high && tenfold <= twice && twice <= pass && every <= mean, 'AlgoEng order');
    return {
      model, setting, harness: 'OpenCode', trials: 3, score, low, high, preserveScorePrecision: true,
      // The paper prices one attempt. Each task gets three attempts.
      metrics: { pass, twice, tenfold, mean, every, costPerAttempt: numberIn(price, 0, Infinity) },
    };
  }), 8);
}

export default {
  benchmark: 'algoeng', url: 'https://github.com/GalenChen320/algoeng#results', feed,
  terms: 'The authors publish Table 1 in their public repository.',
  headline: 'The authors report geometric mean speedup across 153 attempts. Slower attempts and failures count as 1×.',
  reference: ['OpenCode'],
  stats: {
    pass: { name: 'Pass rate', unit: '%', better: 'higher' },
    twice: { name: 'Attempts at 2× or faster', unit: '%', better: 'higher' },
    tenfold: { name: 'Attempts at 10× or faster', unit: '%', better: 'higher' },
    mean: { name: 'Tasks with two attempts at 2× on average', unit: 'count', better: 'higher' },
    every: { name: 'Tasks with two attempts at 2× on every input', unit: 'count', better: 'higher' },
    costPerAttempt: { name: 'Mean API cost per attempt', unit: 'usd', better: 'lower',
      note: 'List prices include failed attempts and exclude the sandbox and verifier.' },
  },
  exactMetrics: ['costPerAttempt'],
  async fetch() { return algoEngRows(await fetchText(feed)); },
} satisfies Leaderboard;
