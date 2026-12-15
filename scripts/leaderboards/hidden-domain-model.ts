import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// The paragraph before Table 2 gives mean completeness and precision across all 1,008 descriptions. The deterministic evaluator compares each diagram with its reference.
const digest = '6066f65d54962a972b575772cc3454b293566c34300e7ecc9213d0ab504f72d8';
const rows: LeaderboardRow[] = [
  {"model": "GPT-4o", "score": 52.9, "metrics": {"precision": 50.0}, "harness": "Few-shot", "trials": 1},
  {"model": "GPT-4o-mini", "score": 55, "metrics": {"precision": 34.3}, "harness": "Multi-Step Iterative Generator", "trials": 1},
  {"model": "GPT-4o-mini", "score": 55.5, "metrics": {"precision": 58.4}, "harness": "Agent-based generator", "trials": 1},
];

const board: Leaderboard = {
  "benchmark": "hidden-domain-model",
  "url": "https://arxiv.org/pdf/2612.22397",
  "feed": "https://arxiv.org/pdf/2612.22397",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "The paragraph before Table 2 gives mean completeness and precision across all 1,008 descriptions. The deterministic evaluator compares each diagram with its reference.",
  "harnesses": "system",
  "reference": [
    "Few-shot"
  ],
  "stats": {
    "precision": {
      "name": "Overall precision",
      "unit": "%",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
