// Figure 2, SR(1) table and Section 3, SR(1).
// Published paper SHA-256 1fd790d1f518593c4fa51abd9ce84046ba9245337c15a5ff8162b0b967281e66.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Argon 4", "score": 88.5, "setting": "One hour", "harness": "OpenCode"},
  {"model": "Sol 6.2", "score": 81.2, "setting": "One hour", "harness": "Codex"},
  {"model": "Sol 6.1", "score": 78.8, "setting": "One hour", "harness": "Codex"},
  {"model": "Sonnet 5.5", "score": 73.3, "setting": "One hour", "harness": "Claude Code"},
  {"model": "Qwen3.8 27B", "score": 71.5, "setting": "One hour", "harness": "OpenCode"},
  {"model": "Haiku 5.5", "score": 70.9, "setting": "One hour", "harness": "Claude Code"},
  {"model": "Qwen3.6 35B", "score": 55.2, "setting": "One hour", "harness": "OpenCode"},
  {"model": "Gemma 4 31B", "score": 55.2, "setting": "One hour", "harness": "OpenCode"},
  {"model": "Gemma 4 12B", "score": 20.0, "setting": "One hour", "harness": "OpenCode"},
  {"model": "Nemotron 3.5 30B", "score": 17.6, "setting": "One hour", "harness": "OpenCode"},
];

const board: Leaderboard = {
  benchmark: "w3b",
  url: "https://arxiv.org/abs/2612.33378",
  feed: "https://arxiv.org/pdf/2612.33378",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  harnesses: "system",
  headline: "The authors evaluate each model and harness as a single agent across 165 tasks.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
