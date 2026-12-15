import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2 averages scores across all 158 tasks on a 0–100 scale. Tables 3 and 5 give alternative grading rules and task groups. Table 6 estimates cost and usage per recorded rollout.
const digest = '4e295d82bb4ba6d1879a062a0957ac357d24465e7b5af91a4c4a6f53d1c24b1a';
const rows: LeaderboardRow[] = [
  {"model": "GPT-6.2-Astra", "score": 88.3, "metrics": {"at80": 85.4, "construction": 88.7, "form": 80.67, "spatial": 94.06, "structure": 91.37, "transition": 87.9, "completion": 96.62, "motion": 87.65, "physical": 78.02, "state": 95.11, "major": 87.07, "majorC": 87.51, "majorT": 86.63, "strict": 81.47, "strictC": 80.19, "strictT": 82.76, "perfectC": 11.4, "perfectT": 14.6, "perfect": 2.5, "stylizedrender": 90.94, "realcapture": 87.45, "animation": 84.96, "simulation": 90.25, "diagram": 92.46, "painting": 80.03, "pixelart": 95.85, "environment": 89.85, "machine": 90.91, "animal": 82.78, "robot": 90.95, "human": 79.29, "vehicle": 93.64, "cache": 87.4, "totalTokens": 10790000, "median": 85.0, "q1": 66.8, "q3": 127.2, "duration": 99.5}, "setting": "max", "harness": "Codex", "tokens": 107500, "cost": 18.67},
  {"model": "GPT-6.2-sol", "score": 84.58, "metrics": {"at80": 74.7, "construction": 84.97, "form": 75.7, "spatial": 91.11, "structure": 88.09, "transition": 84.19, "completion": 94.79, "motion": 81.57, "physical": 71.31, "state": 96.17, "major": 82.61, "majorC": 82.98, "majorT": 82.25, "strict": 76.31, "strictC": 74.5, "strictT": 78.12, "perfectC": 5.7, "perfectT": 8.9, "perfect": 0.0, "stylizedrender": 88.3, "realcapture": 83.29, "animation": 79.3, "simulation": 87.6, "diagram": 88.33, "painting": 78.34, "pixelart": 98.48, "environment": 86.33, "machine": 87.64, "animal": 78.17, "robot": 88.89, "human": 76.04, "vehicle": 85.63, "cache": 88.6, "totalTokens": 7970000, "median": 85.4, "q1": 70.6, "q3": 112.7, "duration": 92.6}, "setting": "max", "harness": "Codex", "tokens": 96200, "cost": 3.47},
  {"model": "Kimi K3.1 Pro", "score": 62.26, "metrics": {"at80": 5.7, "construction": 60.73, "form": 57.68, "spatial": 61.31, "structure": 63.2, "transition": 63.79, "completion": 81.71, "motion": 62.28, "physical": 50.38, "state": 72.74, "major": 55.15, "majorC": 52.71, "majorT": 57.59, "strict": 46.43, "strictC": 40.56, "strictT": 52.3, "perfectC": 0.6, "perfectT": 0.0, "perfect": 0.0, "stylizedrender": 67.61, "realcapture": 58.87, "animation": 56.08, "simulation": 66.71, "diagram": 71.93, "painting": 53.92, "pixelart": 78.55, "environment": 64.98, "machine": 62.65, "animal": 52.65, "robot": 69.68, "human": 53.53, "vehicle": 67.62, "cache": 91.2, "totalTokens": 20530000, "median": 137.7, "q1": 112.3, "q3": 173.3, "duration": 149.8}, "setting": "max", "harness": "Claude Code", "tokens": 113100, "cost": 8.42, "open": true},
  {"model": "GLM-5.4", "score": 53.5, "metrics": {"at80": 1.3, "construction": 51.62, "form": 54.01, "spatial": 44.26, "structure": 56.61, "transition": 55.37, "completion": 77.66, "motion": 57.11, "physical": 40.82, "state": 60.74, "major": 43.05, "majorC": 39.31, "majorT": 46.78, "strict": 35.24, "strictC": 28.58, "strictT": 41.9, "perfectC": 0.0, "perfectT": 0.6, "perfect": 0.0, "stylizedrender": 54.82, "realcapture": 51.08, "animation": 51.41, "simulation": 56.5, "diagram": 68.61, "painting": 49.35, "pixelart": 63.57, "environment": 54.78, "machine": 54.77, "animal": 46.97, "robot": 60.07, "human": 50.83, "vehicle": 49.67, "cache": 98.6, "totalTokens": 14140000, "median": 145.8, "q1": 103.5, "q3": 190.9, "duration": 151.7}, "setting": "max", "harness": "Claude Code", "tokens": 104800, "cost": 4.34},
  {"model": "Qwen4-Max", "score": 52.0, "metrics": {"at80": 2.5, "construction": 51.16, "form": 50.28, "spatial": 47.46, "structure": 55.75, "transition": 52.83, "completion": 71.12, "motion": 53.59, "physical": 39.08, "state": 59.73, "major": 42.3, "majorC": 40.02, "majorT": 44.58, "strict": 35.1, "strictC": 30.35, "strictT": 39.84, "perfectC": 0.0, "perfectT": 0.0, "perfect": 0.0, "stylizedrender": 54.51, "realcapture": 51.18, "animation": 46.76, "simulation": 59.49, "diagram": 49.93, "painting": 43.36, "pixelart": 68.12, "environment": 56.45, "machine": 50.52, "animal": 44.51, "robot": 53.24, "human": 47.0, "vehicle": 50.36, "cache": 93.7, "totalTokens": 16470000, "median": 89.6, "q1": 71.5, "q3": 132.7, "duration": 108.2}, "setting": "xhigh", "harness": "Claude Code", "tokens": 130200, "cost": 6.01},
  {"model": "Doubao-Seed-Evolving", "score": 47.14, "metrics": {"at80": 1.3, "construction": 44.97, "form": 50.59, "spatial": 34.31, "structure": 50.01, "transition": 49.3, "completion": 65.42, "motion": 51.34, "physical": 34.78, "state": 56.41, "major": 34.99, "majorC": 29.77, "majorT": 40.22, "strict": 29.49, "strictC": 22.83, "strictT": 36.15, "perfectC": 0.0, "perfectT": 0.6, "perfect": 0.0, "stylizedrender": 48.35, "realcapture": 44.69, "animation": 45.46, "simulation": 50.34, "diagram": 65.86, "painting": 40.61, "pixelart": 40.81, "environment": 50.42, "machine": 49.39, "animal": 43.32, "robot": 46.31, "human": 42.13, "vehicle": 36.5, "cache": 93.9, "totalTokens": 19920000, "median": 137.5, "q1": 109.2, "q3": 169.9, "duration": 141.8}, "setting": "max", "harness": "Claude Code", "tokens": 190800, "cost": 5.26},
  {"model": "Qwen4-35B-A3B", "score": 46.64, "metrics": {"at80": 0.0, "construction": 45.08, "form": 48.24, "spatial": 37.47, "structure": 49.53, "transition": 48.19, "completion": 64.96, "motion": 49.22, "physical": 34.17, "state": 55.6, "major": 34.27, "majorC": 29.9, "majorT": 38.63, "strict": 28.36, "strictC": 22.37, "strictT": 34.36, "perfectC": 0.6, "perfectT": 0.0, "perfect": 0.0, "stylizedrender": 48.83, "realcapture": 44.14, "animation": 43.3, "simulation": 52.18, "diagram": 56.4, "painting": 41.45, "pixelart": 48.04, "environment": 49.6, "machine": 47.19, "animal": 40.94, "robot": 48.47, "human": 39.68, "vehicle": 46.86, "totalTokens": 22180000, "median": 117.2, "q1": 86.2, "q3": 175.0, "duration": 136.1}, "setting": "xhigh", "harness": "Claude Code", "tokens": 168500, "cost": 1.38, "open": true},
  {"model": "DeepSeek V4.1 Flash", "score": 44.46, "metrics": {"at80": 0.0, "construction": 42.8, "form": 45.83, "spatial": 33.69, "structure": 48.9, "transition": 46.11, "completion": 60.09, "motion": 49.86, "physical": 31.72, "state": 52.09, "major": 32.66, "majorC": 28.46, "majorT": 36.87, "strict": 27.55, "strictC": 22.24, "strictT": 32.86, "perfectC": 0.6, "perfectT": 0.0, "perfect": 0.0, "stylizedrender": 44.33, "realcapture": 44.0, "animation": 41.28, "simulation": 49.64, "diagram": 53.15, "painting": 43.05, "pixelart": 55.18, "environment": 46.04, "machine": 47.52, "animal": 41.92, "robot": 47.57, "human": 40.39, "vehicle": 31.14, "cache": 93.3, "totalTokens": 78700000, "median": 206.9, "q1": 181.9, "q3": 225.1, "duration": 209.6}, "setting": "max", "harness": "Claude Code", "tokens": 761600, "cost": 2.87, "open": true},
];

const board: Leaderboard = {
  "benchmark": "4dcodearena",
  "url": "https://arxiv.org/pdf/2612.22564",
  "feed": "https://arxiv.org/pdf/2612.22564",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 2 averages scores across all 158 tasks on a 0–100 scale. Tables 3 and 5 give alternative grading rules and task groups. Table 6 estimates cost and usage per recorded rollout.",
  "harnesses": "system",
  "parts": {
    "stylizedrender": {
      "name": "Stylized render",
      "group": "Visual style"
    },
    "realcapture": {
      "name": "Real capture",
      "group": "Visual style"
    },
    "animation": {
      "name": "Animation",
      "group": "Visual style"
    },
    "simulation": {
      "name": "Simulation",
      "group": "Visual style"
    },
    "diagram": {
      "name": "Diagram",
      "group": "Visual style"
    },
    "painting": {
      "name": "Painting",
      "group": "Visual style"
    },
    "pixelart": {
      "name": "Pixel art",
      "group": "Visual style"
    },
    "environment": {
      "name": "Environment",
      "group": "Primary subject"
    },
    "machine": {
      "name": "Machine",
      "group": "Primary subject"
    },
    "animal": {
      "name": "Animal",
      "group": "Primary subject"
    },
    "robot": {
      "name": "Robot",
      "group": "Primary subject"
    },
    "human": {
      "name": "Human",
      "group": "Primary subject"
    },
    "vehicle": {
      "name": "Vehicle",
      "group": "Primary subject"
    }
  },
  "stats": {
    "construction": {
      "name": "World construction",
      "unit": "score",
      "better": "higher"
    },
    "form": {
      "name": "Entity form and appearance",
      "unit": "score",
      "better": "higher"
    },
    "spatial": {
      "name": "Spatial configuration",
      "unit": "score",
      "better": "higher"
    },
    "structure": {
      "name": "Structural integrity and support",
      "unit": "score",
      "better": "higher"
    },
    "transition": {
      "name": "World transition",
      "unit": "score",
      "better": "higher"
    },
    "completion": {
      "name": "Task completion and consistency",
      "unit": "score",
      "better": "higher"
    },
    "motion": {
      "name": "Motion and behavior",
      "unit": "score",
      "better": "higher"
    },
    "physical": {
      "name": "Physical interaction and causality",
      "unit": "score",
      "better": "higher"
    },
    "state": {
      "name": "Dependent dynamics and state change",
      "unit": "score",
      "better": "higher"
    },
    "at80": {
      "name": "Tasks scoring at least 80",
      "unit": "%",
      "better": "higher"
    },
    "major": {
      "name": "Major-Zero mean",
      "unit": "score",
      "better": "higher"
    },
    "majorC": {
      "name": "Major-Zero construction",
      "unit": "score",
      "better": "higher"
    },
    "majorT": {
      "name": "Major-Zero transition",
      "unit": "score",
      "better": "higher"
    },
    "strict": {
      "name": "Strict binary mean",
      "unit": "score",
      "better": "higher"
    },
    "strictC": {
      "name": "Strict binary construction",
      "unit": "score",
      "better": "higher"
    },
    "strictT": {
      "name": "Strict binary transition",
      "unit": "score",
      "better": "higher"
    },
    "perfectC": {
      "name": "Perfect construction",
      "unit": "%",
      "better": "higher"
    },
    "perfectT": {
      "name": "Perfect transition",
      "unit": "%",
      "better": "higher"
    },
    "perfect": {
      "name": "Perfect tasks",
      "unit": "%",
      "better": "higher"
    },
    "cache": {
      "name": "Prompt cache hit rate",
      "unit": "%"
    },
    "totalTokens": {
      "name": "Mean total tokens",
      "unit": "tokens",
      "better": "lower"
    },
    "median": {
      "name": "Median duration",
      "unit": "minutes",
      "better": "lower"
    },
    "duration": {
      "name": "Mean duration",
      "unit": "minutes",
      "better": "lower"
    },
    "q1": {
      "name": "First quartile of duration",
      "unit": "minutes"
    },
    "q3": {
      "name": "Third quartile of duration",
      "unit": "minutes"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
