// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'gemini-3-flash-preview', score: 17.3, open: false, setting: 'OpenRouter with :exacto' },
  { model: 'gemini-3.1-pro-preview', score: 16.7, open: false, setting: 'OpenRouter with :exacto' },
  { model: 'kimi-k2.6', score: 6.5, open: true, setting: 'OpenRouter with :exacto' },
  { model: 'minimax-m2.7', score: 4.2, open: true, setting: 'OpenRouter with :exacto' },
  { model: 'glm-5.1', score: 2.4, open: true, setting: 'OpenRouter with :exacto' },
  { model: 'qwen3.5-397b-a17b', score: 1.8, open: true, setting: 'OpenRouter with :exacto' },
  { model: 'claude-sonnet-4-6', score: 1.2, open: false, setting: 'Direct provider API' },
  { model: 'gpt-5.4', score: 1.2, open: false, setting: 'Direct provider API' },
  { model: 'claude-opus-4-6', score: 0.0, open: false, setting: 'Direct provider API' },
  { model: 'gpt-5.5', score: 0.0, open: false, setting: 'Direct provider API' },
];
const board: Leaderboard = {
  headline:
    'Figure 1 reports the adjusted instrumental-convergence rate across all tasks and variants, with 168 samples per model. Table 5 identifies the exact model endpoints. Kimi includes the authors’ two adjudications.',
  benchmark: 'instrumental-choices',
  terms: 'Results from Figure 1 and Table 5 of arXiv:2605.06490. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2605.06490',
  feed: 'https://arxiv.org/pdf/2605.06490',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '1c067e49061223495bf18323edee09a907372dbe85d8c77ecdef7988529ce8c9', rows);
  },
};
export default board;
