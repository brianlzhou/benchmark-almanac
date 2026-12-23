// Table 1, general model block, Overall Avg..
// Published paper SHA-256 6456df79da969a4d963c515d709901a7f6d749107732a5660a1adc8a1be719df.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "InternVL3-8B", "score": 43.8, "setting": "Zero-shot"},
  {"model": "Qwen3-VL-8B", "score": 56.2, "setting": "Zero-shot"},
  {"model": "LLaVA-OV-8B", "score": 44.4, "setting": "Zero-shot"},
  {"model": "MiniCPM-V-4.5", "score": 49.24, "setting": "Zero-shot"},
  {"model": "LLaVA-V-7B", "score": 40.95, "setting": "Zero-shot"},
];

const board: Leaderboard = {
  benchmark: "smg-qa",
  url: "https://arxiv.org/abs/2612.32039",
  feed: "https://arxiv.org/pdf/2612.32039",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  headline: "Zero-shot general models only. The paper gives no checkpoint for Gemini 2.5 Pro, which appears only in the detailed table.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
