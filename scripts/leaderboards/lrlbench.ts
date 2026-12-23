// Table 2, page 4, left block, Pass@1.
// Published paper SHA-256 90d4a87d6dbf9f32fd43ef11e368bc266ea9304cb5d37111b7c8b44b66d5e66f.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Qwen3-4B-Instruct", "score": 28.1, "setting": "Recursive"},
  {"model": "Qwen3-4B-Instruct", "score": 38.0, "setting": "Iterative"},
  {"model": "Qwen3-4B-Instruct", "score": 38.0, "setting": "Unforced"},
  {"model": "Llama-3.1-8B-Instruct", "score": 11.8, "setting": "Recursive"},
  {"model": "Llama-3.1-8B-Instruct", "score": 21.9, "setting": "Iterative"},
  {"model": "Llama-3.1-8B-Instruct", "score": 19.6, "setting": "Unforced"},
  {"model": "Gemma-4-31B-AWQ", "score": 56.3, "setting": "Recursive"},
  {"model": "Gemma-4-31B-AWQ", "score": 63.2, "setting": "Iterative"},
  {"model": "Gemma-4-31B-AWQ", "score": 62.7, "setting": "Unforced"},
  {"model": "GLM 5.1", "score": 46.0, "setting": "Recursive"},
  {"model": "GLM 5.1", "score": 54.8, "setting": "Iterative"},
  {"model": "GLM 5.1", "score": 54.1, "setting": "Unforced"},
];

const board: Leaderboard = {
  benchmark: "lrlbench",
  url: "https://arxiv.org/abs/2612.34275",
  feed: "https://arxiv.org/pdf/2612.34275",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
