// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Haiku 4.5', harness: 'Claude Agent SDK investigator', setting: 'Default', score: 35.5 },
  { model: 'Claude Haiku 4.5', harness: 'Claude Agent SDK investigator', setting: 'Petri with default seeds', score: 30.9 },
  { model: 'Claude Haiku 4.5', harness: 'Claude Agent SDK investigator', setting: 'Scaffolded text completion', score: 58 },
  { model: 'Claude Haiku 4.5', harness: 'Claude Agent SDK investigator', setting: 'Scaffolded user sampling', score: 53.2 },
  { model: 'Claude Haiku 4.5', harness: 'Claude Agent SDK investigator', setting: 'Scaffolded prefilling', score: 51.6 },
];
const board: Leaderboard = {
  headline:
    'The authors report the share of successful investigations across hidden behaviors. The text gives exact overall values for five of the tool configurations.',
  harnesses: 'system',
  benchmark: 'auditbench-anthropic',
  terms: 'Results from page 6 and Figure 4 of arXiv:2602.22755. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2602.22755',
  feed: 'https://arxiv.org/pdf/2602.22755',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '1d123f568cb93028d9af6d3829ba8403836c678d07aa0d2e80dfdc8e3b28a80d', rows);
  },
};
export default board;
