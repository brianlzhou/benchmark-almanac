import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// GLM-5 report, PDF page 28 lines 1–45 (Figure 11, Translation panel, MENT-SNS).
// The light bar identifies GLM-4.7. The dark bar identifies GLM-5.

const rows: LeaderboardRow[] = [
  {"model": "GLM-4.7", "score": 993},
  {"model": "GLM-5", "score": 1013},
];

const board: Leaderboard = {
  benchmark: "ment-sns",
  url: "https://arxiv.org/abs/2602.15763v2",
  feed: "https://arxiv.org/pdf/2602.15763v2",
  terms: "Z.ai reports these two scores in the public GLM-5 paper, Figure 11. The reader checks the cited arXiv version.",
  static: "paper",
  headline: "Z.ai reports pairwise translation ratings for the social network portion of MENT. GPT-4.1 compares each response with a fixed baseline.",
  async fetch() {
    return paperChartRows(board.feed, "e20742ff36e08dc361de6973f7f72ad38e107edf8fd92d2a777a8428fc9b8f0e", rows);
  },
};
export default board;
