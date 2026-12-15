// Orbach et al., SWE-KERNEL-BENCH, Table 8 and Section 5.1. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "Claude Opus 5",
    "score": 38,
    "setting": "oneshot · H100",
    "harness": "Claude Code",
    "cost": 0.71,
    "trials": 1,
    "metrics": {
      "correct": 80,
      "speed": 0.9,
      "totalTokens": 310000,
      "turns": 13.7
    }
  },
  {
    "model": "Claude Opus 5",
    "score": 58,
    "setting": "gpu-tools · H100",
    "harness": "Claude Code",
    "cost": 0.67,
    "trials": 1,
    "metrics": {
      "correct": 92,
      "speed": 1.13,
      "totalTokens": 285000,
      "turns": 15.4
    }
  },
  {
    "model": "GPT-5.6 Sol",
    "score": 34,
    "setting": "oneshot · H100",
    "harness": "Codex",
    "cost": 0.19,
    "trials": 1,
    "metrics": {
      "correct": 81,
      "speed": 0.84,
      "totalTokens": 54000,
      "turns": 4.5
    }
  },
  {
    "model": "GPT-5.6 Sol",
    "score": 44,
    "setting": "gpu-tools · H100",
    "harness": "Codex",
    "cost": 0.43,
    "trials": 1,
    "metrics": {
      "correct": 90,
      "speed": 0.88,
      "totalTokens": 367000,
      "turns": 12.5
    }
  },
  {
    "model": "Gemini 3.1 Pro",
    "score": 26,
    "setting": "oneshot · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.53,
    "trials": 1,
    "metrics": {
      "correct": 78,
      "speed": 0.71,
      "totalTokens": 230000,
      "turns": 11.1
    }
  },
  {
    "model": "Gemini 3.1 Pro",
    "score": 39,
    "setting": "gpu-tools · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.46,
    "trials": 1,
    "metrics": {
      "correct": 86,
      "speed": 0.79,
      "totalTokens": 193000,
      "turns": 14.0
    }
  },
  {
    "model": "Qwen3.5",
    "score": 9,
    "setting": "oneshot · H100 · FP8",
    "harness": "mini-SWE-agent",
    "cost": 0.09,
    "trials": 1,
    "metrics": {
      "correct": 45,
      "speed": 0.42,
      "totalTokens": 138000,
      "turns": 9.1
    }
  },
  {
    "model": "Qwen3.5",
    "score": 11,
    "setting": "gpu-tools · H100 · FP8",
    "harness": "mini-SWE-agent",
    "cost": 0.2,
    "trials": 1,
    "metrics": {
      "correct": 65,
      "speed": 0.37,
      "totalTokens": 372000,
      "turns": 24.6
    }
  },
  {
    "model": "DeepSeek-V4-Pro",
    "score": 8,
    "setting": "oneshot · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.36,
    "trials": 1,
    "metrics": {
      "correct": 41,
      "speed": 0.5,
      "totalTokens": 391000,
      "turns": 14.7
    }
  },
  {
    "model": "DeepSeek-V4-Pro",
    "score": 12,
    "setting": "gpu-tools · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.4,
    "trials": 1,
    "metrics": {
      "correct": 62,
      "speed": 0.52,
      "totalTokens": 403000,
      "turns": 24.2
    }
  },
  {
    "model": "Kimi-K2.5",
    "score": 8,
    "setting": "oneshot · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.05,
    "trials": 1,
    "metrics": {
      "correct": 39,
      "speed": 0.54,
      "totalTokens": 90000,
      "turns": 7.3
    }
  },
  {
    "model": "Kimi-K2.5",
    "score": 13,
    "setting": "gpu-tools · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.07,
    "trials": 1,
    "metrics": {
      "correct": 67,
      "speed": 0.44,
      "totalTokens": 195000,
      "turns": 17.2
    }
  },
  {
    "model": "gpt-oss-120b",
    "score": 2,
    "setting": "oneshot · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.01,
    "trials": 1,
    "metrics": {
      "correct": 63,
      "speed": 0.19,
      "totalTokens": 52000,
      "turns": 8.3
    }
  },
  {
    "model": "gpt-oss-120b",
    "score": 3,
    "setting": "gpu-tools · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.05,
    "trials": 1,
    "metrics": {
      "correct": 78,
      "speed": 0.26,
      "totalTokens": 339000,
      "turns": 24.8
    }
  },
  {
    "model": "MiniMax-M2.5",
    "score": 2,
    "setting": "oneshot · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.06,
    "trials": 1,
    "metrics": {
      "correct": 36,
      "speed": 0.3,
      "totalTokens": 157000,
      "turns": 11.5
    }
  },
  {
    "model": "MiniMax-M2.5",
    "score": 6,
    "setting": "gpu-tools · H100",
    "harness": "mini-SWE-agent",
    "cost": 0.12,
    "trials": 1,
    "metrics": {
      "correct": 64,
      "speed": 0.33,
      "totalTokens": 363000,
      "turns": 26.1
    }
  }
];
const board: Leaderboard = {
  "benchmark": "swe-kernel-bench",
  "url": "https://arxiv.org/pdf/2612.21630#page=26",
  "feed": "https://arxiv.org/pdf/2612.21630",
  "terms": "Published results from Orbach et al., SWE-KERNEL-BENCH, Table 8 and Section 5.1. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "harnesses": "system",
  "aliases": {
    "Qwen3.5": "qwen3-5-397b-a17b"
  },
  "stats": {
    "correct": {
      "name": "Correct solutions",
      "unit": "%",
      "better": "higher"
    },
    "speed": {
      "name": "Geometric mean speedup against gold on correct solutions",
      "unit": "speedup",
      "better": "higher"
    },
    "totalTokens": {
      "name": "Mean total tokens per task",
      "unit": "tokens"
    },
    "turns": {
      "name": "Mean session turns",
      "unit": "count"
    }
  },
  fetch() {
    return paperChartRows(this.feed, 'f16b9b6c74b2659395a834cdf9cd69a719d0607056958d5f2856624a79b7afeb', rows);
  },
};
export default board;
