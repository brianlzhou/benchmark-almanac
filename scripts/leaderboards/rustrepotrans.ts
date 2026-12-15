// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'DeepSeek-R1-0528',
    score: 51.5,
    metrics: {
      dsr: 62.1,
      passDelta: -22.2,
      dsrDelta: -26.9,
      redundancy: 92.7,
      incomplete: 35.8,
      syntax: 96.6,
      tokenRate: 100.9,
      ccRate: 103.2,
    },
    setting: 'Temperature 0, all dependencies',
    open: true,
    params: 671,
  },
  {
    model: 'DeepSeek-V3-0324',
    score: 50.1,
    metrics: { dsr: 58.7, passDelta: -16.2, dsrDelta: -26.3, redundancy: 86.2, syntax: 97.8, tokenRate: 99.5, ccRate: 93.5 },
    setting: 'Temperature 0, all dependencies',
    open: true,
    params: 671,
  },
  {
    model: 'Claude 3.5 Sonnet (June 2024)',
    score: 43.5,
    metrics: { dsr: 56.5, passDelta: -30.8, dsrDelta: -31.2, redundancy: 99.4, syntax: 95.5, ccRate: 103.7 },
    setting: 'Temperature 0, all dependencies',
    open: false,
  },
  {
    model: 'Qwen-2.5-coder-32B (variant unspecified)',
    score: 34.4,
    metrics: { dsr: 38.9, passDelta: -22.3, dsrDelta: -38.4 },
    setting: 'Temperature 0, all dependencies',
    open: true,
    params: 32,
  },
];
const board: Leaderboard = {
  headline:
    'Table III gives first-attempt Pass@1 on RustRepoTrans. DSR@1 allows one debugging attempt. Four of the seven models have exact table entries.',
  stats: {
    dsr: { name: 'DSR@1 with one debugging attempt', unit: '%', better: 'higher' },
    passDelta: { name: 'Pass@1 change from CodeTransOcean (percentage points)', unit: 'score', better: 'higher' },
    dsrDelta: { name: 'DSR@1 change from CodeTransOcean (percentage points)', unit: 'score', better: 'higher' },
    redundancy: { name: 'Redundancy impact rate', unit: '%' },
    incomplete: { name: 'Incompleteness impact rate', unit: '%', better: 'higher' },
    syntax: { name: 'Syntactical differences identification rate', unit: '%', better: 'higher' },
    tokenRate: { name: 'Token rate', unit: '%', better: 'higher' },
    ccRate: { name: 'Cyclomatic complexity rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Claude 3.5 Sonnet (June 2024)': 'claude-3-5-sonnet',
  },
  benchmark: 'rustrepotrans',
  terms: 'Results from Tables II–III and the discussion of Figure 11 of arXiv:2411.13990. The paper lists CC BY 4.0.',
  url: 'https://arxiv.org/abs/2411.13990',
  feed: 'https://arxiv.org/html/2411.13990',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '9f09ab9c5721d8161f306e75e9e4837d53057c0209a194e71e3093178127c859', rows);
  },
};
export default board;
