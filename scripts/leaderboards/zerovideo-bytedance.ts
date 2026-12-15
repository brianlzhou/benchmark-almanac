import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// PDF page 9 lines 6–9 (Long-form video table). PDF page 15 lines 5–10 (Table 10). PDF page 9 lines 50–52 (Evaluation coverage).

const rows: LeaderboardRow[] = [
  {"model": "Seed1.8", "score": 6.9, "setting": "without VideoCut"},
  {"model": "Seed1.8", "score": 18.8, "setting": "with VideoCut"},
  {"model": "Seed2.0", "score": 14.5, "setting": "without VideoCut"},
  {"model": "Seed2.0 Pro", "score": 27.9, "setting": "with VideoCut"},
];

const board: Leaderboard = {
  benchmark: "zerovideo-bytedance",
  url: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/research/Seed-1.8-Modelcard.pdf",
  feed: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/research/Seed-1.8-Modelcard.pdf",
  terms: "ByteDance publishes these comparisons in the Seed1.8 and Seed2.0 model cards.",
  static: "paper",
  headline: "ByteDance compares models on 101 ZeroVideo questions. The two reports distinguish scores with and without VideoCut.",
  async fetch() {
    await chartRows("https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2/0214/Seed2.0%20Model%20Card.pdf", "2e5654744368514e843864bb149cd24704b847e0417d494a5e827286ca39fe55", []);
    return chartRows(board.feed, "79bcbf9cb4cf7aca4882cbb6d97f008dd8b15954ed985156b4ddec071c32e5c3", rows);
  },
};
export default board;
