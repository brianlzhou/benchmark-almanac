import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// PDF page 53 lines 16–37 (Table 11, MSQA row 32). PDF page 53 lines 40–45 (Multicultural SimpleQA).

const rows: LeaderboardRow[] = [
  {"model": "Seed2.1 Turbo", "score": 42.0},
  {"model": "Seed2.1 Pro", "score": 50.2},
];

const board: Leaderboard = {
  benchmark: "msqa-bytedance",
  url: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2.1/Seed2_1_Model_Card.pdf",
  feed: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2.1/Seed2_1_Model_Card.pdf",
  terms: "ByteDance publishes the MSQA comparison in Table 11 of its Seed2.1 model card.",
  static: "paper",
  headline: "ByteDance reports the overall MSQA percentage across 1,086 questions in 11 languages.",
  async fetch() {
    return chartRows(board.feed, "36e9990979faee86453d567462b3f9d7b0a63c4837764e2d2b1c918be02bd65b", rows);
  },
};
export default board;
