import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// An asterisk on a score marks Tencent’s own run. Preserve that attribution only where printed.

// Hy4 preview appendix, Hy-CompanyBench V2. The report does not name a harness for this row.
const image1 = "https://huggingface.co/tencent/Hy4-preview/resolve/main/assets/benchmark-appendix.jpg";
const rows1: LeaderboardRow[] = [
  { model: "Hy3", score: 29.8, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
  { model: "DeepSeek V4 Pro 0813", submitter: "Tencent", score: 64.4, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
  { model: "Qwen 3.8 Max", submitter: "Tencent", score: 63.3, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
  { model: "Kimi K3", submitter: "Tencent", score: 63.3, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
  { model: "GPT 5.6 Sol", submitter: "Tencent", score: 70.6, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
  { model: "Claude Opus 5", submitter: "Tencent", score: 72.7, harness: "Coding agent (harness undisclosed)", setting: "Hy4 preview report, highest reasoning effort", link: image1 },
];

// Hy4 appendix, Hy-CompanyBench 2.0. Use the later report for both repeated cells since it explicitly names the harnesses.
const image2 = "https://huggingface.co/tencent/Hy4/resolve/main/assets/benchmark-appendix.jpg";
const rows2: LeaderboardRow[] = [
  { model: "Hy4 preview", score: 62.4, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
  { model: "Hy4", score: 78.8, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
  { model: "GLM-5.3", submitter: "Tencent", score: 64.5, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
  { model: "DeepSeek-V4.1-Flash-1017", submitter: "Tencent", score: 79.5, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
  { model: "Kimi K3.1 Pro", submitter: "Tencent", score: 70, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
  { model: "GPT-6.1 Sol", submitter: "Tencent", score: 70.2, harness: "Codex", setting: "Hy4 report, highest reasoning effort, Codex 0.154.0", link: image2 },
  { model: "Claude Opus 5.5", submitter: "Tencent", score: 72.3, harness: "Claude Code", setting: "Hy4 report, highest reasoning effort, Claude Code 2.1.234", link: image2 },
];

const board: Leaderboard = {
  benchmark: "hy-companybench-2-tencent", static: 'paper',
  url: "https://huggingface.co/tencent/Hy4",
  feed: image1 + ', ' + image2,
  terms: "Tencent publishes these comparison charts on Hugging Face. Its robots.txt allows general reads. The model licenses do not establish a separate results license.",
  headline: "Tencent calls this test V2 in the Hy4 preview report and 2.0 in the Hy4 report. The later report specifies the harness versions.",
  harnesses: 'system',
  async fetch() {
    return [
      ...await chartRows(image1, '02c751bf51c52c52cc02094561d7144bbfe3e27084d48d8a405d580da3554e21', rows1),
      ...await chartRows(image2, '7ce08997cd3c67a54db99d03bd1405c8079f3ab4b8abeddb342a5679834436c2', rows2),
    ];
  },
};
export default board;
