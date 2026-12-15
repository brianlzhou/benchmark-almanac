import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 3 reports the percentage of 301 functional checks passed across 70 tasks. Each model runs in OpenCode and Pi. Token counts and elapsed time are per run.
const digest = 'b50171eca2c60dd1a54092003c5fbe318c5f2d338ac0bb028816b81ce4118672';
const rows: LeaderboardRow[] = [
  {"model": "GPT-5.6-Sol", "score": 37.5, "metrics": {"noDiff": 0.0, "build": 2.0, "incomplete": 57.0, "full": 11.0, "passed": 113.0, "nonCache": 97000, "cached": 1208000, "seconds": 317.5}, "harness": "OpenCode", "setting": "Medium reasoning", "tokens": 6000, "trials": 1},
  {"model": "GPT-5.6-Sol", "score": 32.2, "metrics": {"noDiff": 5.0, "build": 5.0, "incomplete": 53.0, "full": 7.0, "passed": 97.0, "nonCache": 45000, "cached": 280000, "seconds": 259.3}, "harness": "Pi", "setting": "Medium reasoning", "tokens": 5000, "trials": 1},
  {"model": "GLM-5.2", "score": 17.6, "metrics": {"noDiff": 0.0, "build": 0.0, "incomplete": 67.0, "full": 3.0, "passed": 53.0, "nonCache": 555000, "cached": 2486000, "seconds": 960.6}, "harness": "OpenCode", "setting": "Medium reasoning", "tokens": 15000, "trials": 1},
  {"model": "GLM-5.2", "score": 29.9, "metrics": {"noDiff": 0.0, "build": 0.0, "incomplete": 61.0, "full": 9.0, "passed": 90.0, "nonCache": 450000, "cached": 1602000, "seconds": 788.6}, "harness": "Pi", "setting": "Medium reasoning", "tokens": 16000, "trials": 1},
  {"model": "MiniMax-M3", "score": 20.6, "metrics": {"noDiff": 1.0, "build": 0.0, "incomplete": 61.0, "full": 8.0, "passed": 62.0, "nonCache": 273000, "cached": 3110000, "seconds": 683.0}, "harness": "OpenCode", "setting": "Medium reasoning", "tokens": 14000, "trials": 1},
  {"model": "MiniMax-M3", "score": 18.3, "metrics": {"noDiff": 3.0, "build": 3.0, "incomplete": 59.0, "full": 5.0, "passed": 55.0, "nonCache": 86000, "cached": 1913000, "seconds": 603.6}, "harness": "Pi", "setting": "Medium reasoning", "tokens": 13000, "trials": 1},
  {"model": "Kimi-2.7", "score": 22.3, "metrics": {"noDiff": 0.0, "build": 0.0, "incomplete": 67.0, "full": 3.0, "passed": 67.0, "nonCache": 75000, "cached": 1807000, "seconds": 431.6}, "harness": "OpenCode", "setting": "Medium reasoning", "tokens": 11000, "trials": 1},
  {"model": "Kimi-2.7", "score": 15.3, "metrics": {"noDiff": 30.0, "build": 1.0, "incomplete": 35.0, "full": 4.0, "passed": 46.0, "nonCache": 108000, "cached": 1058000, "seconds": 343.2}, "harness": "Pi", "setting": "Medium reasoning", "tokens": 10000, "trials": 1},
];

const board: Leaderboard = {
  "benchmark": "swe-openharmony",
  "url": "https://arxiv.org/pdf/2612.20489",
  "feed": "https://arxiv.org/pdf/2612.20489",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 3 reports the percentage of 301 functional checks passed across 70 tasks. Each model runs in OpenCode and Pi. Token counts and elapsed time are per run.",
  "harnesses": "system",
  "stats": {
    "noDiff": {
      "name": "Tasks without a patch",
      "unit": "count",
      "better": "lower"
    },
    "build": {
      "name": "Build failures",
      "unit": "count",
      "better": "lower"
    },
    "incomplete": {
      "name": "Incomplete builds that compiled",
      "unit": "count",
      "better": "lower"
    },
    "full": {
      "name": "Fully solved tasks",
      "unit": "count",
      "better": "higher"
    },
    "passed": {
      "name": "Functional points passed",
      "unit": "count",
      "better": "higher"
    },
    "nonCache": {
      "name": "Uncached input tokens",
      "unit": "tokens",
      "better": "lower"
    },
    "cached": {
      "name": "Cached input tokens",
      "unit": "tokens"
    },
    "seconds": {
      "name": "Time per task",
      "unit": "seconds",
      "better": "lower"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
