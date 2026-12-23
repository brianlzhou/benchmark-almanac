// Table 2, proprietary and open-weight models, Overall.
// Published paper SHA-256 44c58dec0a920ffb7852a633598e678c163aa49a6775e7f54382a61268cc4dfd.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Gemini 3.8 Flash", "score": 85.7},
  {"model": "Gemini 3.5 Flash", "score": 82.0},
  {"model": "Gemini 3.5 Flash-Lite", "score": 54.3},
  {"model": "GPT-6.1 Sol", "score": 81.3},
  {"model": "GPT-6.1 Terra", "score": 80.7},
  {"model": "GPT-6 Luna", "score": 48.7},
  {"model": "GPT-5.6 Luna", "score": 49.0},
  {"model": "GPT-5.4", "score": 57.3},
  {"model": "Qwen2.5-VL-3B", "score": 38.3},
  {"model": "Qwen2.5-VL-7B", "score": 39.5},
  {"model": "Qwen2.5-VL-32B", "score": 49.8},
  {"model": "Qwen2.5-VL-72B", "score": 55.2},
  {"model": "Qwen3-VL-4B", "score": 46.4},
  {"model": "Qwen3-VL-8B", "score": 50.6},
  {"model": "Qwen3-VL-32B", "score": 54.4},
  {"model": "Qwen3.5-9B", "score": 50.7},
  {"model": "Qwen3.8-27B", "score": 56.3},
  {"model": "InternVL3.5-8B", "score": 43.5},
  {"model": "InternVL3.5-38B", "score": 51.8},
  {"model": "LLaVA-OneVision-7B", "score": 38.0},
  {"model": "MiniCPM-V 4.6", "score": 41.5},
  {"model": "GLM-4.6V-Flash", "score": 47.3},
  {"model": "Gemma 4 31B", "score": 57.4},
];

const board: Leaderboard = {
  benchmark: "specuspace",
  url: "https://arxiv.org/abs/2612.33040",
  feed: "https://arxiv.org/pdf/2612.33040",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
