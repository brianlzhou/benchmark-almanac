// Table 1, page 5, Intended.
// Published paper SHA-256 962e7f2309bdcb43702fab58df226741721c9c977e3d570aed1bffe847e67133.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "GPT-5.6 Sol", "score": 65.2},
  {"model": "Claude Sonnet 5", "score": 44.9},
  {"model": "Qwen3-VL 8B", "score": 43.3},
  {"model": "Qwen3-VL 235B", "score": 38.8},
  {"model": "Llama 4 Maverick", "score": 37.1},
  {"model": "Llama 4 Scout", "score": 36.5},
  {"model": "Mistral Small 3.2", "score": 36.0},
  {"model": "Qwen2.5-VL 72B", "score": 34.3},
  {"model": "GPT-4o mini", "score": 33.7},
  {"model": "Gemma 3 27B", "score": 32.6},
];

const board: Leaderboard = {
  benchmark: "plottwist",
  url: "https://arxiv.org/abs/2612.33210",
  feed: "https://arxiv.org/pdf/2612.33210",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  headline: "First choices on unmarked images. The paper gives no checkpoint for GPT-4o, which appears only in the detailed table.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
