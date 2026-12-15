// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4 (1106)',
    harness: 'SWE-RAG',
    score: 0.73,
    cost: 0.24,
    metrics: { correct: 4, different: 16, incorrect: 2, incomplete: 1, totalPatches: 23, costPerFix: 32.5, seconds: 30 },
  },
  {
    model: 'gpt-3.5-turbo-16k-0613',
    harness: 'SWE-RAG',
    score: 0.55,
    cost: 0.05,
    metrics: { correct: 3, different: 11, incorrect: 6, incomplete: 0, totalPatches: 20, costPerFix: 10, seconds: 30 },
  },
  {
    model: 'GPT-4 (1106)',
    harness: 'SWE-Agent',
    score: 0.55,
    cost: 3.59,
    metrics: { correct: 3, different: 14, incorrect: 3, incomplete: 0, totalPatches: 32, costPerFix: 655, seconds: 240 },
  },
  {
    model: 'gpt-4o-2024-05-13',
    harness: 'AutoCodeRover v20240620',
    score: 3.83,
    cost: 0.46,
    metrics: { correct: 21, different: 7, incorrect: 15, incomplete: 3, totalPatches: 42, costPerFix: 12.61, seconds: 270 },
  },
];
const board: Leaderboard = {
  headline:
    'Section 4 reports manually validated resolution rates on all 548 SWE-Bench+ issues. Table 3 gives the patch counts. Table 4 gives the costs and generation times.',
  harnesses: 'system',
  aliases: {
    'GPT-4 (1106)': 'gpt-4-turbo-nov-2023',
    'gpt-3.5-turbo-16k-0613': 'gpt-3-5-turbo-16k',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
  },
  stats: {
    correct: { name: 'Correct fixes', unit: 'count', better: 'higher' },
    different: { name: 'Different files or functions', unit: 'count', better: 'lower' },
    incorrect: { name: 'Incorrect fixes', unit: 'count', better: 'lower' },
    incomplete: { name: 'Incomplete fixes', unit: 'count', better: 'lower' },
    totalPatches: { name: 'Total patches, as printed', unit: 'count' },
    costPerFix: { name: 'Cost per issue fixed', unit: 'usd', better: 'lower' },
    seconds: { name: 'Average time per instance', unit: 'seconds', better: 'lower' },
  },
  benchmark: 'swe-bench-plus',
  terms: 'Results from Sections 4 and 5 and Tables 3 and 4 of arXiv:2410.06992. The paper lists CC BY 4.0.',
  url: 'https://arxiv.org/abs/2410.06992',
  feed: 'https://arxiv.org/html/2410.06992',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '25d4fb0cedaa4ca7d5553f01cff6ec1f5f86c32a33d0f7a37a0293bda002d611', rows);
  },
};
export default board;
