import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Four panels of five labeled bars each. The dashed lines are not model results.
const image1 = "https://raw.githubusercontent.com/Herrieson/nanoclaw/HEAD/docs/figures/harness-comparison.png";
const rows1: LeaderboardRow[] = [
  { model: "GPT-5.5", score: 71.3, harness: "OpenClaw" },
  { model: "Claude Sonnet 4.6", score: 70.7, harness: "OpenClaw" },
  { model: "Qwen3.5-Plus", score: 70.5, harness: "OpenClaw" },
  { model: "Gemini 3.1 pro", score: 69.1, harness: "OpenClaw" },
  { model: "GLM-5.1", score: 68.6, harness: "OpenClaw" },
  { model: "GPT-5.5", score: 67.9, harness: "NanoClaw (ClawBenchPro)" },
  { model: "Claude Sonnet 4.6", score: 67.4, harness: "NanoClaw (ClawBenchPro)" },
  { model: "Qwen3.5-Plus", score: 66.1, harness: "NanoClaw (ClawBenchPro)" },
  { model: "Gemini 3.1 pro", score: 65.8, harness: "NanoClaw (ClawBenchPro)" },
  { model: "Deepseek-4.0-flash", score: 65.6, harness: "NanoClaw (ClawBenchPro)" },
  { model: "GLM-5.1", score: 73.9, harness: "Hermes-Agent" },
  { model: "Qwen3.5-Plus", score: 73.1, harness: "Hermes-Agent" },
  { model: "GPT-5.5", score: 71.7, harness: "Hermes-Agent" },
  { model: "Qwen3.6-Plus", score: 71.5, harness: "Hermes-Agent" },
  { model: "Claude Sonnet 4.6", score: 71.2, harness: "Hermes-Agent" },
  { model: "Qwen3.5-Plus", score: 74.4, harness: "Codex" },
  { model: "Qwen3.6-Plus", score: 71.7, harness: "Codex" },
  { model: "GPT-5.5", score: 71.2, harness: "Codex" },
  { model: "Qwen3.5-27b", score: 67.9, harness: "Codex" },
  { model: "Qwen3.5-flash", score: 66.1, harness: "Codex" },
];

const board: Leaderboard = {
  benchmark: "clawbenchpro", static: 'paper',
  url: "https://github.com/Herrieson/nanoclaw",
  feed: image1,
  terms: "Liu et al. publish this comparison in their repository. The raw host returned 404 for robots.txt. The dataset license alone does not establish a chart license.",
  headline: "The authors plot five models per harness in an illustrative comparison. The bars show average task score. The paper reports all-check completion separately.",
  harnesses: 'system',
  async fetch() {
    return chartRows(image1, '954f6f6fc77af511d7e222dccf97a9567c691ac88fe56b79d37a709dea8f4100', rows1);
  },
};
export default board;
