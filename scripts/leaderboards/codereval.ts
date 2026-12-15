import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Figure 3(a–b) p. 8, all four regions of each ChatGPT circle. Tables 3, 4 and 6 pp. 7, 8 and 10. Sections 4 and 5.1–5.3.
const rows: PaperComponents[] = [
  {
    model: 'ChatGPT (gpt-3.5-turbo, snapshot unspecified)',
    metrics: {
      python1T6: 21.13,
      python5: 27.31,
      python: 30,
      java1: 35.39,
      java5: 42.77,
      java: 46.09,
      python1T3: 21.04,
      pythonSolvedCodeGen: 7,
      pythonSolvedBoth: 32,
      pythonSolvedPanGu: 12,
      pythonSolvedAlone: 18,
      pythonStandalone1: 35.87,
      pythonStandalone5: 43.56,
      pythonStandalone10: 47.62,
      pythonNonStandalone1: 15.45,
      pythonNonStandalone5: 21.18,
      pythonNonStandalone10: 23.35,
      javaSolvedCodeGen: 5,
      javaSolvedBoth: 56,
      javaSolvedPanGu: 18,
      javaSolvedAlone: 27,
      javaStandalone1: 64.88,
      javaStandalone5: 68.65,
      javaStandalone10: 70.0,
      javaNonStandalone1: 19.67,
      javaNonStandalone5: 28.97,
      javaNonStandalone10: 33.33,
    },
    setting: 'Original docstrings, 10 samples per function, nucleus sampling, temperature 0.8, window 1024',
  },
];

const board: Leaderboard = {
  benchmark: 'codereval',
  url: 'https://arxiv.org/abs/2302.00288',
  feed: 'https://arxiv.org/pdf/2302.00288',
  terms: 'Results from arXiv:2302.00288.',
  static: 'paper',
  headline:
    'We count each ChatGPT solution in Figure 3 once and divide by all 460 Python and Java problems. Pass@10 requires a passing solution within ten samples using the original docstrings.',
  parts: {
    python: { name: 'Python Pass@10', unit: '%', better: 'higher', group: 'Language' },
    java: { name: 'Java Pass@10', unit: '%', better: 'higher', group: 'Language' },
    pythonStandalone10: { name: 'Python standalone Pass@10', unit: '%', better: 'higher', group: 'Function type' },
    pythonNonStandalone10: {
      name: 'Python non-standalone Pass@10',
      unit: '%',
      better: 'higher',
      group: 'Function type',
    },
    javaStandalone10: { name: 'Java standalone Pass@10', unit: '%', better: 'higher', group: 'Function type' },
    javaNonStandalone10: {
      name: 'Java non-standalone Pass@10',
      unit: '%',
      better: 'higher',
      group: 'Function type',
    },
  },
  stats: {
    python1T3: {
      name: 'Python Pass@1, Table 3',
      unit: '%',
      better: 'higher',
      note: 'Table 6 reports a different original-prompt value.',
    },
    python1T6: {
      name: 'Python Pass@1, Table 6',
      unit: '%',
      better: 'higher',
      note: 'Table 3 reports a different original-prompt value.',
    },
    java1: { name: 'Java Pass@1', unit: '%', better: 'higher' },
    python5: { name: 'Python Pass@5', unit: '%', better: 'higher' },
    java5: { name: 'Java Pass@5', unit: '%', better: 'higher' },
    pythonSolvedCodeGen: {
      name: 'Python problems solved with CodeGen only',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    pythonSolvedBoth: {
      name: 'Python problems solved with both other models',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    pythonSolvedPanGu: {
      name: 'Python problems solved with PanGu-Coder only',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    pythonSolvedAlone: {
      name: 'Python problems solved by ChatGPT alone',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    pythonStandalone1: { name: 'Python standalone Pass@1', unit: '%', better: 'higher' },
    pythonStandalone5: { name: 'Python standalone Pass@5', unit: '%', better: 'higher' },
    pythonNonStandalone1: { name: 'Python non-standalone Pass@1', unit: '%', better: 'higher' },
    pythonNonStandalone5: { name: 'Python non-standalone Pass@5', unit: '%', better: 'higher' },
    javaSolvedCodeGen: {
      name: 'Java problems solved with CodeGen only',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    javaSolvedBoth: {
      name: 'Java problems solved with both other models',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    javaSolvedPanGu: {
      name: 'Java problems solved with PanGu-Coder only',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    javaSolvedAlone: {
      name: 'Java problems solved by ChatGPT alone',
      unit: 'count',
      note: 'A disjoint region of the ChatGPT circle in Figure 3.',
    },
    javaStandalone1: { name: 'Java standalone Pass@1', unit: '%', better: 'higher' },
    javaStandalone5: { name: 'Java standalone Pass@5', unit: '%', better: 'higher' },
    javaNonStandalone1: { name: 'Java non-standalone Pass@1', unit: '%', better: 'higher' },
    javaNonStandalone5: { name: 'Java non-standalone Pass@5', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'b1c6d638da6e4b998c05ac6be8d89816340b488ccf8cce135300f2a066d8b821',
      completePaperScores(rows, {
        kind: 'rate',
        keys: [
          'pythonSolvedCodeGen',
          'pythonSolvedBoth',
          'pythonSolvedPanGu',
          'pythonSolvedAlone',
          'javaSolvedCodeGen',
          'javaSolvedBoth',
          'javaSolvedPanGu',
          'javaSolvedAlone',
        ],
        denominator: 460,
      }),
    );
  },
};
export default board;
