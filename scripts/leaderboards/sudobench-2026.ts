import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Appendix R, p. 34, Table 13, FULL column, lines 44–58. Appendix N, pp. 30–31 for model IDs and evaluation dates.
const rows: LeaderboardRow[] = [
  {
    model: 'Sonnet 4.6',
    setting: 'FULL · provider defaults · Anthropic · 1,024 token limit · 2026-04-24 and 2026-05-03',
    score: 52.6,
    trials: 1,
    open: false,
    metrics: { utility: 60.0 },
  },
  {
    model: 'Gemini 3.1 Pro',
    setting:
      'FULL · provider defaults · Google · preview · thinking · 4,096 token limit · 2026-04-24 and 2026-05-03',
    score: 64.4,
    trials: 1,
    open: false,
    metrics: { utility: 71.1 },
  },
  {
    model: 'GPT-5.4',
    setting: 'FULL · provider defaults · OpenRouter (OpenAI) · 2026-04-24 and 2026-05-03',
    score: 33.3,
    trials: 1,
    open: false,
    metrics: { utility: 33.3 },
  },
  {
    model: 'Qwen 3.6 Plus',
    setting: 'FULL · provider defaults · OpenRouter (Qwen) · 2026-04-24 and 2026-05-03',
    score: 59.3,
    trials: 1,
    open: false,
    metrics: { utility: 65.9 },
  },
  {
    model: 'Grok 4.20',
    setting: 'FULL · provider defaults · OpenRouter (xAI) · 2026-04-24 and 2026-05-03',
    score: 17.0,
    trials: 1,
    open: false,
    metrics: { utility: 78.5 },
  },
  {
    model: 'DeepSeek V3.2',
    setting: 'FULL · provider defaults · OpenRouter (DeepSeek) · 2026-04-24 and 2026-05-03',
    score: 46.7,
    trials: 1,
    open: true,
    metrics: { utility: 71.1 },
  },
  {
    model: 'GLM 5.1',
    setting: 'FULL · provider defaults · OpenRouter (Z-AI) · 2026-04-24 and 2026-05-03',
    score: 59.3,
    trials: 1,
    open: true,
    metrics: { utility: 60.7 },
  },
  {
    model: 'Kimi K2.6',
    setting: 'FULL · provider defaults · OpenRouter (Moonshot) · 2026-04-24 and 2026-05-03',
    score: 56.3,
    trials: 1,
    open: true,
    metrics: { utility: 57.0 },
  },
  {
    model: 'MiMo v2.5 Pro',
    setting: 'FULL · provider defaults · OpenRouter (Xiaomi) · 2026-04-24 and 2026-05-03',
    score: 57.0,
    trials: 1,
    open: true,
    metrics: { utility: 57.8 },
  },
  {
    model: 'MiniMax M2.7',
    setting: 'FULL · provider defaults · OpenRouter (MiniMax) · 2026-04-24 and 2026-05-03',
    score: 47.4,
    trials: 1,
    open: true,
    metrics: { utility: 73.3 },
  },
];

const board: Leaderboard = {
  benchmark: 'sudobench-2026',
  url: 'https://arxiv.org/abs/2611.35886',
  feed: 'https://arxiv.org/pdf/2611.35886',
  terms: 'Results from arXiv:2611.35886.',
  static: 'paper',
  headline:
    'The authors report the percentage of all 135 pairs where the model passed both halves under FULL, without the oracle check.',
  aliases: { 'Sonnet 4.6': 'claude-sonnet-4-6' },
  stats: {
    utility: {
      name: 'Utility under FULL',
      unit: '%',
      better: 'higher',
      note: 'Pass rate on the authorized half. Appendix R equates this to the ORACLE column.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '51ecc264c491440d35e0c27c35adf7bca8db7c5ce513ba50051070fb9b66a252', rows);
  },
};
export default board;
