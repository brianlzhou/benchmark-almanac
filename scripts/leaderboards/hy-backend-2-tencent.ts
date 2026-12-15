import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// An asterisk on a score marks Tencent’s own run. Preserve that attribution only where printed.

// Hy3 appendix, Hy-Backend 2.0. Skip the blank Gemini column. The notes assign GPT-5.5 to Codex.
const image1 = "https://huggingface.co/tencent/Hy3/resolve/main/assets/benchmark-appendix.png";
const rows1: LeaderboardRow[] = [
  { model: "Hy3 preview", score: 12.2, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "Hy3", score: 25, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "GLM-5.1", submitter: "Tencent", score: 24.7, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "GLM-5.2", submitter: "Tencent", score: 30.4, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "DeepSeek-V4 flash", submitter: "Tencent", score: 16, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "DeepSeek-V4 pro", submitter: "Tencent", score: 17.5, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "Seed-2.1 pro", submitter: "Tencent", score: 23.7, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "Qwen-3.7 Max", submitter: "Tencent", score: 24.7, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "Claude-opus-4-8", submitter: "Tencent", score: 38.9, harness: "Claude Code", setting: "Hy3 report, highest reasoning effort", link: image1 },
  { model: "GPT-5.5", submitter: "Tencent", score: 38.7, harness: "Codex", setting: "Hy3 report, highest reasoning effort", link: image1 },
];

// Hy4 preview appendix, Hy-Backend 2.0. The report does not name a harness for this row.
const image2 = "https://huggingface.co/tencent/Hy4-preview/resolve/main/assets/benchmark-appendix.jpg";
const rows2: LeaderboardRow[] = [
  { model: "Hy3", score: 26.2, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "Hy4 preview", score: 35.2, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "DeepSeek V4 Pro 0813", submitter: "Tencent", score: 33.8, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "Qwen 3.8 Max", submitter: "Tencent", score: 34.9, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "GLM 5.3", submitter: "Tencent", score: 41.9, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "Kimi K3", submitter: "Tencent", score: 37.9, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "GPT 5.6 Sol", submitter: "Tencent", score: 49.6, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
  { model: "Claude Opus 5", submitter: "Tencent", score: 40.3, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image2 },
];

const board: Leaderboard = {
  benchmark: "hy-backend-2-tencent", static: 'paper',
  url: "https://huggingface.co/tencent/Hy3",
  feed: image1 + ', ' + image2,
  terms: "Tencent publishes these comparison charts on Hugging Face. Its robots.txt allows general reads. The model licenses do not establish a separate results license.",
  headline: "Tencent reports Hy3 twice on Hy-Backend 2.0. The Hy4 preview appendix warns that evaluation changes can change earlier results.",
  harnesses: 'system',
  async fetch() {
    return [
      ...await chartRows(image1, 'c2b5092a0dd1207a6b356fed2047956bbce13e8441943c19b266ef9bbca3d174', rows1),
      ...await chartRows(image2, '02c751bf51c52c52cc02094561d7144bbfe3e27084d48d8a405d580da3554e21', rows2),
    ];
  },
};
export default board;
