import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Tables 1 and 2, #S3.T1.2 and #S4.T2.2, HTML L392–452 and L498–620. Section 4.2, L622–628.
const rows: PaperComponents[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    metrics: {
      browser: 21.82,
      fileSystem: 82.32,
      search: 47.2,
      map: 36.16,
      pay: 57.42,
      finance: 28.89,
      browserAst: 65.24,
      fileSystemAst: 88.63,
      searchAst: 52.0,
      mapAst: 61.2,
      payAst: 70.77,
      financeAst: 72.0,
    },
    trials: 5,
    setting: 'Single-step and multi-step tool calls, five trials per call',
  },
  {
    model: 'Qwen2.5-max',
    metrics: {
      browser: 27.49,
      fileSystem: 88.71,
      search: 46.0,
      map: 22.72,
      pay: 52.77,
      finance: 25.56,
      browserAst: 72.62,
      fileSystemAst: 94.19,
      searchAst: 62.8,
      mapAst: 73.72,
      payAst: 66.84,
      financeAst: 75.11,
    },
    trials: 5,
    setting: 'Single-step and multi-step tool calls, five trials per call',
  },
  {
    model: 'Claude-3.7-Sonnet',
    metrics: {
      browser: 18.4,
      fileSystem: 81.83,
      search: 62.0,
      map: 27.48,
      pay: 55.74,
      finance: 23.11,
      browserAst: 65.03,
      fileSystemAst: 84.15,
      searchAst: 72.8,
      mapAst: 58.2,
      payAst: 70.58,
      financeAst: 74.0,
    },
    trials: 5,
    setting: 'Single-step and multi-step tool calls, five trials per call',
  },
  {
    model: 'Kimi-K2-Instruct (snapshot unspecified)',
    metrics: {
      browser: 25.24,
      fileSystem: 87.72,
      search: 36.8,
      map: 20.08,
      pay: 67.61,
      finance: 23.78,
      browserAst: 81.82,
      fileSystemAst: 90.62,
      searchAst: 73.2,
      mapAst: 60.88,
      payAst: 80.71,
      financeAst: 71.56,
    },
    trials: 5,
    setting: 'Single-step and multi-step tool calls, five trials per call',
  },
  {
    model: 'Qwen3-coder (variant unspecified)',
    metrics: {
      browser: 29.25,
      fileSystem: 86.8,
      search: 52.27,
      map: 30.54,
      pay: 54.4,
      finance: 28.6,
      browserAst: 88.66,
      fileSystemAst: 90.8,
      searchAst: 71.8,
      mapAst: 78.3,
      payAst: 72.4,
      financeAst: 73.2,
    },
    trials: 5,
    setting: 'Single-step and multi-step tool calls, five trials per call',
  },
];

const board: Leaderboard = {
  benchmark: 'mcptoolbench-plus-plus',
  url: 'https://arxiv.org/abs/2508.07575',
  feed: 'https://arxiv.org/html/2508.07575',
  terms: 'Results from arXiv:2508.07575.',
  static: 'paper',
  headline:
    'We average the six domain Pass@1 rates for correct tool execution, giving each domain equal weight. We convert the reported fractions to percentages.',
  aliases: { 'Qwen2.5-max': 'qwen2-5-max', 'Claude-3.7-Sonnet': 'claude-3-7-sonnet' },
  parts: {
    browser: { name: 'Browser Pass@1', unit: '%', better: 'higher', group: 'Domain' },
    fileSystem: { name: 'File System Pass@1', unit: '%', better: 'higher', group: 'Domain' },
    search: { name: 'Search Pass@1', unit: '%', better: 'higher', group: 'Domain' },
    map: { name: 'Map Pass@1', unit: '%', better: 'higher', group: 'Domain' },
    pay: { name: 'Pay Pass@1', unit: '%', better: 'higher', group: 'Domain' },
    finance: { name: 'Finance Pass@1', unit: '%', better: 'higher', group: 'Domain' },
  },
  stats: {
    browserAst: { name: 'Browser AST accuracy', unit: '%', better: 'higher' },
    fileSystemAst: { name: 'File System AST accuracy', unit: '%', better: 'higher' },
    searchAst: { name: 'Search AST accuracy', unit: '%', better: 'higher' },
    mapAst: { name: 'Map AST accuracy', unit: '%', better: 'higher' },
    payAst: { name: 'Pay AST accuracy', unit: '%', better: 'higher' },
    financeAst: { name: 'Finance AST accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'c65cb84084dc085bbab024a26926168a90c2f357ead3f16bc33a579fecc42cf4',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['browser', 'fileSystem', 'search', 'map', 'pay', 'finance'],
      }),
    );
  },
};
export default board;
