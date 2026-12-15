// The last row covers the theory exam. The third column contains a dash.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemini 3 Deep Think',
    setting: 'Feb 2026',
    score: 82.8,
    metrics: {},
    link: 'https://storage.googleapis.com/gweb-uniblog-publish-prod/original_images/gemini_3_deep-think_evals_table_1.gif',
  },
  {
    model: 'Gemini 3 Pro Preview',
    setting: 'Thinking High',
    score: 69.6,
    metrics: {},
    link: 'https://storage.googleapis.com/gweb-uniblog-publish-prod/original_images/gemini_3_deep-think_evals_table_1.gif',
  },
  {
    model: 'GPT-5.2',
    setting: 'Thinking xhigh',
    score: 72.0,
    metrics: {},
    link: 'https://storage.googleapis.com/gweb-uniblog-publish-prod/original_images/gemini_3_deep-think_evals_table_1.gif',
  },
];
const board: Leaderboard = {
  benchmark: 'icho-2025',
  static: 'paper',
  host: 'Google',
  url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-deep-think/',
  feed: 'https://storage.googleapis.com/gweb-uniblog-publish-prod/original_images/gemini_3_deep-think_evals_table_1.gif',
  terms:
    'Google publishes the comparison in the evaluation table for the February 2026 update to Gemini 3 Deep Think.',
  headline:
    'Google reports percentages for the full written theory exam in February 2026. The table gives no result for Claude Opus 4.6.',
  async fetch() {
    return chartRows(board.feed, '86a20c0d925275b3bb7591f59a166f7aeb0b7dbfacc2f54a04d37611449baade', rows);
  },
};
export default board;
