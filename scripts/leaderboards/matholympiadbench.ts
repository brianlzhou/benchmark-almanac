import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF page 2 lines 5–7 (Figure 1, rightmost panel, three labels read left to right). PDF page 6 lines 40–56 (MathOlympiadBench and evaluated methods). PDF page 7 lines 45–46 (Results).

const rows: LeaderboardRow[] = [
  {"model": "Goedel-Prover-V2-32B", "score": 60, "setting": "Pass@32"},
  {"model": "Goedel-Prover-V2-32B", "score": 73, "setting": "Pass@32, self-correction mode"},
];

const board: Leaderboard = {
  benchmark: "matholympiadbench",
  url: "https://arxiv.org/abs/2508.03613",
  feed: "https://arxiv.org/pdf/2508.03613",
  terms: "The Goedel-Prover-V2 authors publish the exact counts in Figure 1 of their technical report.",
  static: "paper",
  headline: "The authors count solved problems out of 360 at Pass@32. The self-correction setting allows two additional rounds with verifier feedback.",
  async fetch() {
    return paperChartRows(board.feed, "dcf36c21de4833bfec609bdb0412f64df21dfc9e2711bc66201aac927f72e417", rows);
  },
};
export default board;
