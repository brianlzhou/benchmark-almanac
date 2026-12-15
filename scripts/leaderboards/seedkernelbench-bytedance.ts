import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Seed2.1 Model Card, p. 19, Table 5, SeedKernelBench line, final two model columns. See p. 16 for the reference.
// Keep the unlisted Turbo model distinct from Seed2.1 Pro.

const rows: LeaderboardRow[] = [
  {"model": "Seed2.1-Turbo", "score": 8.6},
  {"model": "Seed2.1-Pro", "score": 9.21},
];

const board: Leaderboard = {
  benchmark: "seedkernelbench-bytedance",
  url: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2.1/Seed2_1_Model_Card.pdf",
  feed: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2.1/Seed2_1_Model_Card.pdf",
  terms: "ByteDance Seed publishes this comparison in its public model card. The reader checks the report digest before returning the fixed results.",
  static: "paper",
  headline: "ByteDance reports average speedup against reference implementations for two Seed2.1 models.",
  async fetch() {
    return chartRows(board.feed, "36e9990979faee86453d567462b3f9d7b0a63c4837764e2d2b1c918be02bd65b", rows);
  },
};
export default board;
