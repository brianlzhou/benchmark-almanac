import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF page 18 lines 24–53 (Figure 9 and preceding prose).

const rows: LeaderboardRow[] = [
  {"metrics": {"implementation": 72.5, "maintenance": 66.0, "refinement": 73.6, "understanding": 75.6}, "model": "K-EXAONE", "score": 71.9, "setting": "Reasoning"},
  {"metrics": {"implementation": 59.4, "maintenance": 61.0, "refinement": 67.3, "understanding": 64.9}, "model": "EXAONE-4.0-32B", "score": 63.2, "setting": "Reasoning"},
];

const board: Leaderboard = {
  benchmark: "code-utility-bench-lg",
  url: "https://arxiv.org/abs/2601.01739",
  feed: "https://arxiv.org/pdf/2601.01739",
  terms: "LG AI Research publishes overall percentages in Appendix D.1 and the category scores in Figure 9 of the K-EXAONE report.",
  static: "paper",
  headline: "LG reports the average share of satisfied rubrics per item. A GPT-5 judge checks five rubrics for each answer.",
  parts: {
    implementation: {"better": "higher", "group": "Task family", "name": "Implementation", "unit": "%"},
    maintenance: {"better": "higher", "group": "Task family", "name": "Maintenance", "unit": "%"},
    refinement: {"better": "higher", "group": "Task family", "name": "Refinement", "unit": "%"},
    understanding: {"better": "higher", "group": "Task family", "name": "Understanding", "unit": "%"},
  },
  async fetch() {
    return paperChartRows(board.feed, "d3505390ac6f0307bd99f5bcef7053cade23c02a6eee1c73c2cbc5ae3d84b53a", rows);
  },
};
export default board;
