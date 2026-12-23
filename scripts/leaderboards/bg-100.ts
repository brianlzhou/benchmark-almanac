// Table 1, RF and Full-Suite Pass Rate columns, Rule Fidelity.
// Published paper SHA-256 b360fb7cd3ebeab37037ce57bc63bf08cea458f1fa42ead6026990e525e53903.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Claude-Opus-5.5", "score": 25.2, "harness": "Claude Code"},
  {"model": "DeepSeek-V4.1-Flash", "score": 26.9, "harness": "Claude Code"},
  {"model": "GLM-5.3-Flash", "score": 21.6, "harness": "Claude Code"},
  {"model": "GPT-6.1 Sol", "score": 31.5, "harness": "Claude Code"},
  {"model": "Qwen3.8-Flash", "score": 19.9, "harness": "Claude Code"},
];

const board: Leaderboard = {
  benchmark: "bg-100",
  url: "https://arxiv.org/abs/2612.34655",
  feed: "https://arxiv.org/pdf/2612.34655",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  reference: ["Claude Code"],
  headline: "Mean Rule Fidelity across five rounds of 100 games.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
