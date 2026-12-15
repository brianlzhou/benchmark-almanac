// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Sonnet 4', score: 63.2, setting: 'Baseline' },
  { model: 'Claude Sonnet 4', score: 72.4, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'Claude Opus 4', score: 68.4, setting: 'Baseline' },
  { model: 'Claude Opus 4', score: 83.2, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'Gemini 2.5 Flash (snapshot unspecified)', score: 56.2, setting: 'Baseline' },
  { model: 'Gemini 2.5 Flash (snapshot unspecified)', score: 68.4, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 68.8, setting: 'Baseline' },
  { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 78.6, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'GPT-4.1', score: 61.8, setting: 'Baseline' },
  { model: 'GPT-4.1', score: 72.0, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'o4-mini', score: 69.4, setting: 'Baseline' },
  { model: 'o4-mini', score: 72.0, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'o3', score: 78.6, setting: 'Baseline', metrics: { diagnosticCost: 7850 } },
  { model: 'o3', score: 81.9, harness: 'MAI-DxO', setting: 'No budget constraint', metrics: { diagnosticCost: 4735 } },
  { model: 'Grok 3', score: 59.9, setting: 'Baseline' },
  { model: 'Grok 3', score: 75.7, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'Llama 4 Maverick', score: 53.6, setting: 'Baseline' },
  { model: 'Llama 4 Maverick', score: 69.1, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'DeepSeek-R1 (snapshot unspecified)', score: 47.4, setting: 'Baseline' },
  { model: 'DeepSeek-R1 (snapshot unspecified)', score: 65.5, harness: 'MAI-DxO', setting: 'No budget constraint' },
  { model: 'GPT-4o', score: 49.3, setting: 'Baseline', metrics: { diagnosticCost: 2745 } },
  { model: 'o3', score: 85.5, harness: 'MAI-DxO', setting: 'Ensemble', metrics: { diagnosticCost: 7184 } },
  { model: 'o3', score: 79.9, harness: 'MAI-DxO', setting: 'Budget constraint' },
];
const board: Leaderboard = {
  headline:
    'Diagnostic accuracy covers 304 cases. Figure 8 compares baseline models with MAI-DxO. The cost measure covers simulated visits and tests per case. It excludes inference.',
  stats: { diagnosticCost: { name: 'Diagnostic cost per case', unit: 'usd', better: 'lower' } },
  harnesses: 'system',
  benchmark: 'sdbench-microsoft',
  terms:
    'Results from Figure 8 and pages 2 and 14 of arXiv:2506.22405. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2506.22405',
  feed: 'https://arxiv.org/pdf/2506.22405',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '87509c425c8f09d0724466d91b67a19ad2562017f76a3df7f7e1b1d05a1ca3ca', rows);
  },
};
export default board;
