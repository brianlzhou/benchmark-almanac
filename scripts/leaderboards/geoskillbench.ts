// Table 2, all 13 tasks and Accuracy row, Accuracy.
// Published paper SHA-256 5b23f5931d41f32c94d72902d8ab5d9dec3f2fdb00617abfabbbbf9cb7920402.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "GPT-5.6-Terra", "score": 42.93, "setting": "No skills"},
  {"model": "GPT-5.6-Terra", "score": 44.09, "setting": "Expert skill discovery"},
  {"model": "GPT-5.6-Terra", "score": 43.89, "setting": "Self-generated plan"},
  {"model": "Qwen3.5-9B", "score": 34.8, "setting": "No skills"},
  {"model": "Qwen3.5-9B", "score": 36.99, "setting": "Expert skill discovery"},
  {"model": "Qwen3.5-9B", "score": 37.15, "setting": "Self-generated plan"},
  {"model": "Qwen2.5-VL-72B", "score": 33.26, "setting": "No skills"},
  {"model": "Qwen2.5-VL-72B", "score": 33.76, "setting": "Expert skill discovery"},
  {"model": "Qwen2.5-VL-72B", "score": 34.75, "setting": "Self-generated plan"},
  {"model": "GPT-5.6-Terra", "score": 46.53, "harness": "GeoSkillAgent"},
];

const board: Leaderboard = {
  benchmark: "geoskillbench",
  url: "https://arxiv.org/abs/2612.32926",
  feed: "https://arxiv.org/html/2612.32926v1",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  harnesses: "system",
  headline: "Mean task accuracy across 13 tasks. GeoSkillAgent uses GPT-5.6-Terra with a separate harness.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
