// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 39.58,
    setting: '128k context, pass@5',
    metrics: {
      sc: 67.0,
      scL1: 90.0,
      scL2: 60.0,
      scL3: 50.0,
      mg: 27.94,
      mgL1: 32.0,
      mgL2: 28.0,
      mgL3: 23.82,
      td: 11.3,
      tdL1: 13.56,
      tdL2: 11.08,
      tdL3: 9.26,
      tg: 64.31,
      tgL1: 70.15,
      tgL2: 67.56,
      tgL3: 55.22,
      ag: 21.85,
      agL1: 26.67,
      agL2: 23.33,
      agL3: 15.55,
      debug: 40.57,
      debugL1: 45.0,
      debugL2: 39.33,
      debugL3: 37.37,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The authors report an average functional pass rate of 39.58% for GPT-4o on 180 tasks. They use pass@5. Table III reports six domain averages and three difficulty levels per domain. The published overall rate differs from a simple mean of the six printed averages.',
  parts: {
    sc: { name: 'Average', unit: '%', better: 'higher', group: 'Specification comprehension' },
    scL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'Specification comprehension' },
    scL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'Specification comprehension' },
    scL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'Specification comprehension' },
    mg: { name: 'Average', unit: '%', better: 'higher', group: 'Model generation' },
    mgL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'Model generation' },
    mgL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'Model generation' },
    mgL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'Model generation' },
    td: { name: 'Average', unit: '%', better: 'higher', group: 'Testcase design' },
    tdL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'Testcase design' },
    tdL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'Testcase design' },
    tdL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'Testcase design' },
    tg: { name: 'Average', unit: '%', better: 'higher', group: 'Testbench generation' },
    tgL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'Testbench generation' },
    tgL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'Testbench generation' },
    tgL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'Testbench generation' },
    ag: { name: 'Average', unit: '%', better: 'higher', group: 'SVA generation' },
    agL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'SVA generation' },
    agL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'SVA generation' },
    agL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'SVA generation' },
    debug: { name: 'Average', unit: '%', better: 'higher', group: 'DUT/TB debug' },
    debugL1: { name: 'Level 1', unit: '%', better: 'higher', group: 'DUT/TB debug' },
    debugL2: { name: 'Level 2', unit: '%', better: 'higher', group: 'DUT/TB debug' },
    debugL3: { name: 'Level 3', unit: '%', better: 'higher', group: 'DUT/TB debug' },
  },
  benchmark: 'fixme',
  terms:
    'Results from Section IV-A, Section IV-B and Table III (pages 6–7) of arXiv:2507.04276. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2507.04276',
  feed: 'https://arxiv.org/pdf/2507.04276',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'd0ffa67d3921a9405026366bc318dee7fb8177ae0d963ac3a9a5e7a51d5c1a76', rows);
  },
};
export default board;
