import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { check, checked, equal, num, table } from '../lib/boards/companion-paper.ts';

const feed = 'https://arxiv.org/html/2502.18356';

export function parse(html: string) {
  const [head, ...runs] = table(html, 'S3.T1.6',
    '48d7c053f47d7be21da9967ec49814fc19fe746b33e29c505cf9bc3519dd03d9', 8);
  equal(head, ['Model', 'Environment', 'Scaffolding', 'Performance (%) ↑'], 'WebGames fields');
  equal(runs.pop(), ['Human', 'Computer', '-', '95.7±0.6'], 'WebGames human baseline');
  const rows: LeaderboardRow[] = [];
  for (const [label, environment, scaffold, cell] of runs) {
    const value = /^(\d+\.\d)±(\d+\.\d)$/.exec(cell);
    check(value, 'WebGames score');
    // The paper does not name API snapshots or give the Qwen checkpoint suffixes.
    const model = label === 'Proxy' ? label
      : label === 'Claude Computer-Use' ? 'Claude Computer-Use (Sonnet 3.5)'
      : label.startsWith('Qwen') ? label + ' (variant unspecified)' : label + ' (snapshot unspecified)';
    const setting = environment === 'Webbrowser' ? 'Browser' : environment;
    rows.push({
      model, setting: scaffold === '-' ? setting : setting + ' · ' + scaffold,
      score: num(value[1]), metrics: { reportedSpread: num(value[2]) },
    });
  }
  return checked(rows, 6);
}

const board: Leaderboard = {
  benchmark: 'webgames', url: feed + '#S3.T1', feed, static: 'paper',
  terms: 'Thomas et al. publish Table 1 in the original WebGames paper under CC BY 4.0.',
  headline: 'Table 1 gives success rates on the original set of more than 50 challenges. Only Proxy is a hosted assistant.',
  stats: {
    reportedSpread: { name: 'Reported ± value', unit: 'score',
      note: 'Percentage points after ± in Table 1. The authors do not specify an interval type.' },
  },
  async fetch() { return parse(await paperHtml(feed)); },
};
export default board;
