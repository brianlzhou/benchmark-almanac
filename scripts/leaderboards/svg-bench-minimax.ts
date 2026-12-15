import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// MiniMax M3 full scorecard, SVG-Bench between VIBE-V2 and PostTrainBench. Only the last two columns say Thinking.
const image1 = "https://huggingface.co/MiniMaxAI/MiniMax-M3/resolve/main/figures/benchmark.jpeg";
const rows1: LeaderboardRow[] = [
  { model: "MiniMax M3", score: 63.7, harness: "Claude Code", trials: 3 },
  { model: "MiniMax M2.7", score: 48, harness: "Claude Code", trials: 3 },
  { model: "Claude Opus 4.7", score: 62.3, harness: "Claude Code", trials: 3 },
  { model: "GPT 5.5", score: 58.2, harness: "Claude Code", trials: 3 },
  { model: "Gemini 3.1 Pro", score: 59.2, harness: "Claude Code", trials: 3 },
  { model: "Claude Sonnet 4.6", score: 64.1, harness: "Claude Code", trials: 3 },
  { model: "DeepSeek V4 Pro", score: 61.7, harness: "Claude Code", trials: 3 },
  { model: "GLM 5.1", score: 56.9, harness: "Claude Code", setting: "Thinking", trials: 3 },
  { model: "Kimi K2.6", score: 60, harness: "Claude Code", setting: "Thinking", trials: 3 },
];

const board: Leaderboard = {
  benchmark: "svg-bench-minimax", static: 'paper',
  url: "https://huggingface.co/MiniMaxAI/MiniMax-M3",
  feed: image1,
  terms: "MiniMax publishes the full M3 chart on Hugging Face. Robots.txt allows general reads. No separate score license was found.",
  headline: "MiniMax averages three runs in Claude Code and uses a vision-language model to assess the rendered SVGs.",
  reference: ["Claude Code"],
  async fetch() {
    return chartRows(image1, 'b4bc02e54f508f540e71a9286905477c780934bb79c0b17cd5892b6338313e57', rows1);
  },
};
export default board;
