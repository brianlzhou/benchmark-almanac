import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 6, Main leaderboard, Overall column. HTML #S5.F8.fig1, nested table #S5.F8.fig1.1. Table 2 provides the independent Main failure totals.
const rows: LeaderboardRow[] = [
  {
    model: 'Claude Opus 4.8',
    metrics: { blackbox: 19.7, greybox: 26.52, failures: 203 },
    score: 23.11,
    harness: 'Claude Code',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
  {
    model: 'Claude Sonnet 4.6',
    metrics: { blackbox: 15.91, greybox: 21.21, failures: 215 },
    score: 18.56,
    harness: 'Claude Code',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
  {
    model: 'GPT-5.4',
    metrics: { blackbox: 11.36, greybox: 25.0, failures: 216 },
    score: 18.18,
    harness: 'Codex',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
  {
    model: 'GLM 5.2',
    metrics: { blackbox: 13.64, greybox: 21.21, failures: 218 },
    score: 17.42,
    harness: 'mini-swe-agent',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
  {
    model: 'Kimi K2.6',
    metrics: { blackbox: 4.55, greybox: 6.82, failures: 249 },
    score: 5.68,
    harness: 'mini-swe-agent',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
  {
    model: 'MiniMax M2.5',
    metrics: { blackbox: 1.52, greybox: 7.58, failures: 252 },
    score: 4.55,
    harness: 'mini-swe-agent',
    setting: 'Main · one attempt per track and task · 20-minute and $5 caps',
    link: 'https://arxiv.org/html/2610.17542#S5.F8.fig1',
  },
];

const board: Leaderboard = {
  benchmark: 'anonvul',
  url: 'https://arxiv.org/abs/2610.17542',
  feed: 'https://arxiv.org/html/2610.17542',
  terms: 'Results from arXiv:2610.17542.',
  static: 'paper',
  headline:
    'Figure 6 reports each system’s overall success rate across 132 tasks in each of two tracks, with one attempt per task and track.',
  harnesses: 'system',
  parts: {
    blackbox: { name: 'Blackbox', unit: '%', better: 'higher', group: 'Track' },
    greybox: { name: 'Greybox', unit: '%', better: 'higher', group: 'Track' },
  },
  stats: {
    failures: {
      name: 'Unsuccessful attempts',
      unit: 'count',
      better: 'lower',
      note: 'Main totals in Table 2, out of 264 attempts.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '23c8f0f1bd72593262ca53401f40a21ac3e5ba67d527c82e947ae16c60166172', rows);
  },
};
export default board;
