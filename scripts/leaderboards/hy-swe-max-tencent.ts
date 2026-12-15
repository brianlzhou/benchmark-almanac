import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// An asterisk on a score marks Tencent’s own run. Preserve that attribution only where printed.

// Hy3 preview, right panel. The cyan segment is Hy2. The Kimi and GLM bars reverse the legend order.
const image1 = "https://huggingface.co/tencent/Hy3-preview/resolve/main/assets/bench_claw_agent2.jpg";
const rows1: LeaderboardRow[] = [
  { model: "Hy2", score: 8.3, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report", link: image1 },
  { model: "Kimi-K2.5", score: 22.7, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report", link: image1 },
  { model: "GLM-5", score: 31.3, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report", link: image1 },
  { model: "Claude-Opus-4.6", score: 44.7, harness: "Coding agent (harness undisclosed)", setting: "Hy3 preview report", link: image1 },
];

// Hy3 appendix, Hy-SWE Max. Skip the blank Gemini column. The notes assign GPT-5.5 to Codex.
const image2 = "https://huggingface.co/tencent/Hy3/resolve/main/assets/benchmark-appendix.png";
const rows2: LeaderboardRow[] = [
  { model: "Hy3 preview", score: 30, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "GLM-5.1", submitter: "Tencent", score: 46.1, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "GLM-5.2", submitter: "Tencent", score: 63.1, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "DeepSeek-V4 flash", submitter: "Tencent", score: 40, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "DeepSeek-V4 pro", submitter: "Tencent", score: 43.1, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "Seed-2.1 pro", submitter: "Tencent", score: 55.1, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "Qwen-3.7 Max", submitter: "Tencent", score: 48.8, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "Claude-opus-4-8", submitter: "Tencent", score: 63.2, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image2 },
  { model: "GPT-5.5", submitter: "Tencent", score: 65.4, harness: "Codex", setting: "Hy3 report, highest reasoning effort", link: image2 },
];

// Hy4 preview appendix, Hy-SWE Max Verified. The notes explicitly assign all models to Claude Code.
const image3 = "https://huggingface.co/tencent/Hy4-preview/resolve/main/assets/benchmark-appendix.jpg";
// Hy3 also scores 49 in the earlier report. This one specifies trials and the turn limit.
const rows3: LeaderboardRow[] = [
  { model: "Hy3", score: 49, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "Hy4 preview", score: 64.2, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "DeepSeek V4 Pro 0813", submitter: "Tencent", score: 65.7, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "Qwen 3.8 Max", submitter: "Tencent", score: 65.2, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "GLM 5.3", submitter: "Tencent", score: 67.2, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "Kimi K3", submitter: "Tencent", score: 65.6, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "GPT 5.6 Sol", submitter: "Tencent", score: 69.8, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
  { model: "Claude Opus 5", submitter: "Tencent", score: 70.1, harness: "Claude Code", setting: "Hy4 preview report, highest reasoning effort, 200 turns", trials: 3, link: image3 },
];

const board: Leaderboard = {
  benchmark: "hy-swe-max-tencent", static: 'paper',
  url: "https://huggingface.co/tencent/Hy4-preview",
  feed: image1 + ', ' + image2 + ', ' + image3,
  terms: "Tencent publishes these comparison charts on Hugging Face. Its robots.txt allows general reads. The model licenses do not establish a separate results license.",
  headline: "Tencent reports Hy-SWE Max under that name and later as Hy-SWE Max Verified. Only the latter appendix specifies 300 tasks and three runs.",
  harnesses: 'system',
  async fetch() {
    return [
      ...await chartRows(image1, 'd8d9e3e6bd57f2cc9e5841c9dff682833339decdfb871b6ef7e310d118641f89', rows1),
      ...await chartRows(image2, 'c2b5092a0dd1207a6b356fed2047956bbce13e8441943c19b266ef9bbca3d174', rows2),
      ...await chartRows(image3, '02c751bf51c52c52cc02094561d7144bbfe3e27084d48d8a405d580da3554e21', rows3),
    ];
  },
};
export default board;
