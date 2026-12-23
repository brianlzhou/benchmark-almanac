// Table 2 and Systems and time limits, Overall.
// Published paper SHA-256 11d776c24575c3c2c09c95a37af5d7f490886c18d0f89653439d954c3c88c892.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "GPT-6.3 Astra", "score": 127.0, "setting": "High effort", "harness": "Codex"},
  {"model": "DeepSeek-V4.1-Flash-1214", "score": 56.1, "setting": "High effort", "harness": "pi"},
  {"model": "MiniMax M4", "score": 32.0, "setting": "High effort", "harness": "Claude Code"},
];

const board: Leaderboard = {
  benchmark: "metaeda-bench",
  url: "https://arxiv.org/abs/2612.35130",
  feed: "https://arxiv.org/pdf/2612.35130",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  harnesses: "system",
  headline: "Each entry pairs a model with a different harness. The reference designs score 100.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
