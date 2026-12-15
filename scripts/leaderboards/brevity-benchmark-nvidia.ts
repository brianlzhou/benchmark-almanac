import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// PDF page 4 lines 45–54 (Response Conciseness). PDF page 5 lines 4–16 (Table 2). PDF page 6 lines 4–15 (Table 3). PDF page 7 lines 20–31 (Table 4). PDF page 9 lines 12–27 (Table 5).

const rows: LeaderboardRow[] = [
  {"model": "Nemotron-3.5 Bolt-E4B", "score": 82.52, "setting": "BF16, reasoning", "trials": 4},
  {"model": "Nemotron-3 Nano-4B", "score": 73.6, "setting": "BF16, reasoning", "trials": 4},
  {"model": "Nemotron-3.5 Bolt-E4B", "score": 78.71, "setting": "BF16, non-reasoning"},
  {"model": "Nemotron-3 Nano-4B", "score": 72.43, "setting": "BF16, non-reasoning"},
  {"model": "Nemotron-3.5 Bolt-E4B-4GB", "score": 82.84, "setting": "Q4_K_M imatrix, reasoning"},
  {"model": "Nemotron-3 Nano-4B", "score": 70.98, "setting": "Q4_K_M, reasoning"},
  {"model": "Nemotron-3.5 Bolt-E4B", "score": 81.29, "setting": "Q4_K_M without imatrix, reasoning"},
  {"model": "Nemotron-3.5 Bolt-E4B", "score": 81.3, "setting": "IQ4_XS imatrix, reasoning"},
  {"model": "Nemotron-3.5 Bolt-E4B", "score": 82.04, "setting": "IQ4_NL imatrix, reasoning"},
];

const board: Leaderboard = {
  benchmark: "brevity-benchmark-nvidia",
  url: "https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Bolt-E4B-4GB-Technical-Report.pdf",
  feed: "https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Bolt-E4B-4GB-Technical-Report.pdf",
  terms: "NVIDIA publishes the Brevity Benchmark comparisons in Tables 3, 4 and 5 of its Nemotron 3.5 Bolt E4B report.",
  static: "paper",
  headline: "NVIDIA averages answer quality and conciseness. It excludes reasoning tokens from the response length. The report distinguishes reasoning mode, precision and calibration.",
  aliases: {"Nemotron-3.5 Bolt-E4B-4GB": "nemotron-3-5-bolt-e4b"},
  async fetch() {
    return chartRows(board.feed, "48d42fa7658dee79adea43c2f4fe2a7a0caaa453ca7e4d0625cfcb239e11435f", rows);
  },
};
export default board;
