import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2, page 6. Appendix B.1, Table 4 for model versions.
const rows: PaperComponents[] = [
  {
    model: 'gpt-5-2025-08-07',
    metrics: {
      core5: 72.5,
      core5Success: 5.4,
      core5Failure: 7.6,
      core10: 38.2,
      core10Success: 11.5,
      core10Failure: 13.0,
      core20: 15.0,
      core20Success: 22.0,
      core20Failure: 23.7,
    },
  },
  {
    model: 'gpt-5-mini-2025-08-07',
    metrics: {
      core5: 16.0,
      core5Success: 5.0,
      core5Failure: 7.9,
      core10: 7.6,
      core10Success: 10.0,
      core10Failure: 14.2,
      core20: 4.2,
      core20Success: 20.0,
      core20Failure: 23.4,
    },
  },
  {
    model: 'gemini-2.5-pro (snapshot unspecified)',
    metrics: {
      core5: 46.5,
      core5Success: 5.5,
      core5Failure: 6.3,
      core10: 14.4,
      core10Success: 10.6,
      core10Failure: 13.2,
      core20: 6.0,
      core20Success: 22.6,
      core20Failure: 24.4,
    },
  },
  {
    model: 'gemini-2.5-flash (snapshot unspecified)',
    metrics: {
      core5: 31.5,
      core5Success: 5.1,
      core5Failure: 1.1,
      core10: 13.8,
      core10Success: 10.3,
      core10Failure: 1.3,
      core20: 7.2,
      core20Success: 20.0,
      core20Failure: 1.3,
    },
  },
  {
    model: 'Qwen3-235B-A22B-Instruct-2507',
    params: 235,
    license: 'Apache-2.0',
    metrics: {
      core5: 11.0,
      core5Success: 5.4,
      core5Failure: 6.1,
      core10: 8.2,
      core10Success: 11.2,
      core10Failure: 11.1,
      core20: 3.8,
      core20Success: 24.1,
      core20Failure: 19.3,
    },
  },
  {
    model: 'gpt-4.1-2025-04-14',
    metrics: {
      core5: 12.0,
      core5Success: 5.2,
      core5Failure: 4.1,
      core10: 2.2,
      core10Success: 10.3,
      core10Failure: 7.1,
      core20: 0.2,
      core20Success: 21.0,
      core20Failure: 12.0,
    },
  },
  {
    model: 'gpt-4.1-mini-2025-04-14',
    metrics: {
      core5: 11.0,
      core5Success: 5.2,
      core5Failure: 5.0,
      core10: 0.0,
      core10Failure: 9.0,
      core20: 0.0,
      core20Failure: 18.9,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'funcbenchgen',
  url: 'https://proceedings.iclr.cc/paper_files/paper/2026/file/338d5741f999f5b1db51a5c87d2df237-Paper-Conference.pdf',
  feed: 'https://proceedings.iclr.cc/paper_files/paper/2026/file/338d5741f999f5b1db51a5c87d2df237-Paper-Conference.pdf',
  terms: 'The authors report the results in the paper in the ICLR proceedings.',
  static: 'paper',
  headline:
    'Unweighted mean of the full success rates for graphs with 5, 10 and 20 core nodes. Each rate covers all tested graph configurations for that size.',
  parts: {
    core5: { name: '5 core nodes', unit: '%', better: 'higher' },
    core10: { name: '10 core nodes', unit: '%', better: 'higher' },
    core20: { name: '20 core nodes', unit: '%', better: 'higher' },
  },
  stats: {
    core5Success: { name: '5 nodes · calls on success', unit: 'count', better: 'lower' },
    core5Failure: { name: '5 nodes · calls on failure', unit: 'count', better: 'lower' },
    core10Success: { name: '10 nodes · calls on success', unit: 'count', better: 'lower' },
    core10Failure: { name: '10 nodes · calls on failure', unit: 'count', better: 'lower' },
    core20Success: { name: '20 nodes · calls on success', unit: 'count', better: 'lower' },
    core20Failure: { name: '20 nodes · calls on failure', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'be8756fb13bb8670f8b0287484a65e13f75710255b561c5f48cf7f72a58f1302',
      completePaperScores(rows, { kind: 'mean', keys: ['core5', 'core10', 'core20'] }),
    );
  },
};
export default board;
