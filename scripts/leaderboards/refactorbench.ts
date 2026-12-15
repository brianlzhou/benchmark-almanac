// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-4 (snapshot unspecified)', harness: 'SWE-agent', setting: 'Lazy instructions', score: 12 },
  { model: 'GPT-4 (snapshot unspecified)', harness: 'SWE-agent', setting: 'Base instructions', score: 22 },
  { model: 'GPT-4 (snapshot unspecified)', harness: 'SWE-agent', setting: 'Descriptive instructions', score: 27 },
  { model: 'Claude 3.5 Sonnet (snapshot unspecified)', harness: 'SWE-agent', setting: 'Descriptive instructions', score: 35 },
  { model: 'GPT-4o (snapshot unspecified)', harness: 'SWE-agent 1.0', setting: 'Base instructions', score: 21 },
  { model: 'GPT-4o (snapshot unspecified)', harness: 'SWE-agent 1.0', setting: 'Descriptive instructions', score: 31 },
];
const board: Leaderboard = {
  headline:
    'The authors report complete resolution on 100 refactoring tasks under three instruction styles. For GPT-4 with base instructions, the abstract and Table 2 report 22%. Section 4.2 instead gives 18%. Section 7.3 adds SWE-agent 1.0 with GPT-4o.',
  harnesses: 'system',
  benchmark: 'refactorbench',
  terms:
    'Results from Table 2 and Section 4.2 on pages 5 and 6 and Section 7.3 on page 10 of arXiv:2503.07832. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2503.07832',
  feed: 'https://arxiv.org/pdf/2503.07832',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '73e931c81440ab3ba38a1aac1b64b0d83b1093c07107fb0512293b82b6379f01', rows);
  },
};
export default board;
