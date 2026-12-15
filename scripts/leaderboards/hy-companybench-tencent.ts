import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// An asterisk on a score marks Tencent’s own run. Preserve that attribution only where printed.

// Hy3 appendix, Hy-CompanyBench. Skip the blank Gemini column. The notes assign GPT-5.5 to Codex.
const image1 = "https://huggingface.co/tencent/Hy3/resolve/main/assets/benchmark-appendix.png";
const rows1: LeaderboardRow[] = [
  { model: "Hy3 preview", score: 8.3, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "Hy3", score: 41.7, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "GLM-5.1", submitter: "Tencent", score: 28.3, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "GLM-5.2", submitter: "Tencent", score: 55, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "DeepSeek-V4 flash", submitter: "Tencent", score: 28.3, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "DeepSeek-V4 pro", submitter: "Tencent", score: 18.3, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "Seed-2.1 pro", submitter: "Tencent", score: 20, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "Qwen-3.7 Max", submitter: "Tencent", score: 43.3, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "Claude-opus-4-8", submitter: "Tencent", score: 65, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort" },
  { model: "GPT-5.5", submitter: "Tencent", score: 51.7, harness: "Codex", setting: "Hy3 report, highest reasoning effort" },
];

const board: Leaderboard = {
  benchmark: "hy-companybench-tencent", static: 'paper',
  url: "https://huggingface.co/tencent/Hy3",
  feed: image1,
  terms: "Tencent publishes these comparison charts on Hugging Face. Its robots.txt allows general reads. The model licenses do not establish a separate results license.",
  headline: "The Hy3 appendix reports agent scores for the first Hy-CompanyBench. Tencent used Codex for GPT-5.5 and Claude Code for the other models.",
  harnesses: 'system',
  async fetch() {
    return chartRows(image1, 'c2b5092a0dd1207a6b356fed2047956bbce13e8441943c19b266ef9bbca3d174', rows1);
  },
};
export default board;
