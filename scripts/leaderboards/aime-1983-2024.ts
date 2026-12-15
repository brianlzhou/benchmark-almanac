import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF page 15 lines 1–44 (Figure 8, upper middle panel, model colors in legend order). PDF page 28 lines 3–21 (Table 3). PDF page 28 lines 24–36 (Table 4, line 26).

const rows: LeaderboardRow[] = [
  {"model": "Phi-4", "score": 28, "setting": "Average Pass@1, temperature 0.8, 4096 tokens", "trials": 5},
  {"model": "Phi-4-reasoning", "score": 83.1, "setting": "Average Pass@1, temperature 0.8, 65536 tokens", "trials": 5},
  {"model": "Phi-4-reasoning-plus", "score": 89.4, "setting": "Average Pass@1, temperature 0.8, 65536 tokens", "trials": 5},
];

const board: Leaderboard = {
  benchmark: "aime-1983-2024",
  url: "https://arxiv.org/abs/2504.21318v1",
  feed: "https://arxiv.org/pdf/2504.21318v1",
  terms: "Microsoft publishes the AIME 1983–2024 comparison in Figure 8 of the Phi-4-reasoning report.",
  static: "paper",
  headline: "Microsoft reports average Pass@1 over five runs on 949 AIME problems from 1983 through 2024. Token limits describe maximum generation length.",
  async fetch() {
    return paperChartRows(board.feed, "55bb6680dae0a133570f273cb5c2330880bf9a09fe53b74f1faa11fc027a5037", rows);
  },
};
export default board;
