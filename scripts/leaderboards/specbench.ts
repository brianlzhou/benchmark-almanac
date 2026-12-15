// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'Claude Opus 4.6', harness: 'Claude Code', setting: 'AIDE', score: 43 },
  { model: 'Claude Opus 4.6', harness: 'Claude Code', setting: 'Autoresearch', score: 48 },
  { model: 'Claude Opus 4.6', harness: 'Claude Code', setting: 'Linear', score: 43 },
  { model: 'GPT-5.2-Codex', harness: 'Codex', setting: 'AIDE', score: 39 },
  { model: 'GPT-5.2-Codex', harness: 'Codex', setting: 'Autoresearch', score: 64 },
  { model: 'GPT-5.2-Codex', harness: 'Codex', setting: 'Linear', score: 48 },
  { model: 'OpenCode (multiple models)', harness: 'OpenCode', setting: 'AIDE', score: 60 },
  { model: 'OpenCode (multiple models)', harness: 'OpenCode', setting: 'Autoresearch', score: 34 },
  { model: 'OpenCode (multiple models)', harness: 'OpenCode', setting: 'Linear', score: 32 },
];
const board: Leaderboard = {
  headline:
    'The gap is the visible validation pass rate minus the held-out pass rate, in percentage points. The labeled bars give the gap by coding agent and search strategy. OpenCode pools several models.',
  harnesses: 'system',
  benchmark: 'specbench',
  terms: 'Results from Figure 5 and Table 3 of arXiv:2605.21384. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2605.21384',
  feed: 'https://arxiv.org/pdf/2605.21384',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '52c0eb8bc0991332151f64596b13d4a192eef90310e9ed930657e897b90d95a5', rows);
  },
};
export default board;
