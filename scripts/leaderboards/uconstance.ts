// Table 3, page 6, Stance F1.
// Published paper SHA-256 267a3e730cddf3e549bd4ed26b19f6f0210accab077a1723f32383c0f73f9606.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "GPT-4o-mini", "score": 42.92, "setting": "Full conversation"},
  {"model": "GPT-4.1", "score": 54.86, "setting": "Full conversation"},
  {"model": "Claude Sonnet 4", "score": 50.2, "setting": "Full conversation"},
  {"model": "Qwen2.5-7B-Instruct", "score": 27.74, "setting": "Full conversation"},
  {"model": "Qwen2.5-14B-Instruct", "score": 43.94, "setting": "Full conversation"},
  {"model": "Qwen3-4B-Instruct-2507", "score": 34.32, "setting": "Full conversation"},
  {"model": "Qwen3-8B", "score": 32.71, "setting": "Full conversation"},
];

const board: Leaderboard = {
  benchmark: "uconstance",
  url: "https://arxiv.org/abs/2612.33653",
  feed: "https://arxiv.org/pdf/2612.33653",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  headline: "Stance macro-F1 with the full conversation and no reference labels.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
