// Table 3, page 6 and Section 4.1, Accuracy.
// Published paper SHA-256 af094b3f4b4c0561a27ba4d40135e25fb1c9d7a5e9d3022117da2ad1947a342d.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "GPT-5.6-Luna", "score": 60.6, "setting": "Medium effort", "harness": "Codex"},
  {"model": "Sonnet 5", "score": 50.4, "setting": "Medium effort", "harness": "Claude Code"},
  {"model": "DeepSeek-V4-Flash-0731", "score": 57.5, "harness": "pi"},
  {"model": "Gemma-4-31B-IT", "score": 50.8, "harness": "pi"},
  {"model": "Qwen3.8-27B", "score": 55.5, "harness": "pi"},
];

const board: Leaderboard = {
  benchmark: "halbench",
  url: "https://arxiv.org/abs/2612.34938",
  feed: "https://arxiv.org/pdf/2612.34938",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  harnesses: "system",
  headline: "Accuracy on the 254 questions with matching papers. The authors exclude nine control questions.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
