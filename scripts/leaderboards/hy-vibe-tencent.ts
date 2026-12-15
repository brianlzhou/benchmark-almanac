import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Hy3 preview, center panel. The cyan segment is Hy2. The Kimi and GLM bars reverse the legend order.
const image1 = "https://huggingface.co/tencent/Hy3-preview/resolve/main/assets/bench_claw_agent2.jpg";
const rows1: LeaderboardRow[] = [
  { model: "Hy3 preview", score: 50.5, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report" },
  { model: "Hy2", score: 28.5, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report" },
  { model: "Kimi-K2.5", score: 44, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report" },
  { model: "GLM-5", score: 60, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report" },
  { model: "Claude-Opus-4.6", score: 70, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report" },
];

const board: Leaderboard = {
  benchmark: "hy-vibe-tencent", static: 'paper',
  url: "https://huggingface.co/tencent/Hy3-preview",
  feed: image1,
  terms: "Tencent publishes these comparison charts on Hugging Face. Its robots.txt allows general reads. The model licenses do not establish a separate results license.",
  headline: "The Hy3 preview report compares five agents on Hy-Vibe. Tencent does not identify the harness.",
  harnesses: 'system',
  async fetch() {
    return chartRows(image1, 'd8d9e3e6bd57f2cc9e5841c9dff682833339decdfb871b6ef7e310d118641f89', rows1);
  },
};
export default board;
