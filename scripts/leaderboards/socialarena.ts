// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'gpt-5.1-2025-11-13', score: 1553.0 },
  { model: 'qwen3-max-2026-01-23', score: 1400.0 },
  { model: 'doubao-seed-1-8-251228', score: 1398.5 },
  { model: 'claude-sonnet-4-5-20250929', score: 1321.6 },
  { model: 'gemini-3-pro-preview', score: 1283.8 },
  { model: 'minimax-m2.1', score: 1264.6 },
  { model: 'kimi-k2.5', score: 1251.8 },
  { model: 'glm-5', score: 1241.9 },
  { model: 'qwen3.5-397b-a17b', score: 1225.2 },
  { model: 'gpt-4o-2024-11-20', score: 1189.0 },
  { model: 'gemini-3-flash-preview', score: 1164.7 },
  { model: 'glm-4.7-flash', score: 1018.1 },
  { model: 'qwen3-32b', score: 944.2 },
  { model: 'gpt-oss-20b', score: 915.3 },
  { model: 'olmo-3.1-32b-think', score: 828.5 },
];
const board: Leaderboard = {
  headline:
    'Human annotators compare responses to the same social context. The authors compute Elo ratings from the pairwise results.',
  benchmark: 'socialarena',
  terms: 'Results from Figure 2 of arXiv:2610.39247. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2610.39247',
  feed: 'https://arxiv.org/pdf/2610.39247',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '177e8d2184c7090d19176e99f5cd1aef33a0e4391341bbbf07dd8f7b2faeeb20', rows);
  },
};
export default board;
