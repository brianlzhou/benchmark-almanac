// Compagno et al., Tables 1, 2 and 10. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "GPT-5.5",
    "score": 94.1,
    "low": 89.0,
    "high": 97.0,
    "metrics": {
      "simple": 96.0,
      "double": 96.2,
      "intermittent": 86.7,
      "misleading": 94.3,
      "limited": 96.3,
      "unforeseen": 100.0,
      "costSeconds": 390.0,
      "costLow": 349.0,
      "costHigh": 438.0,
      "wrong": 14.9,
      "wrongLow": 10.1,
      "wrongHigh": 20.2
    }
  },
  {
    "model": "Opus-4.8",
    "score": 93.8,
    "low": 88.0,
    "high": 97.0,
    "metrics": {
      "simple": 100.0,
      "double": 89.8,
      "intermittent": 82.1,
      "misleading": 90.9,
      "limited": 100.0,
      "unforeseen": 40.0,
      "costSeconds": 385.0,
      "costLow": 337.0,
      "costHigh": 435.0,
      "wrong": 20.3,
      "wrongLow": 15.3,
      "wrongHigh": 25.6
    }
  },
  {
    "model": "Qwen-3.7+",
    "score": 84.5,
    "low": 83.0,
    "high": 86.0,
    "metrics": {
      "simple": 94.2,
      "double": 75.6,
      "intermittent": 77.6,
      "misleading": 73.5,
      "limited": 89.0,
      "unforeseen": 4.0,
      "costSeconds": 654.0,
      "costLow": 599.0,
      "costHigh": 711.0,
      "wrong": 38.4,
      "wrongLow": 34.3,
      "wrongHigh": 42.6
    },
    "setting": "Reasoning enabled"
  },
  {
    "model": "Gem-3.5F",
    "score": 82.8,
    "low": 76.0,
    "high": 88.0,
    "metrics": {
      "simple": 96.0,
      "double": 80.4,
      "intermittent": 50.0,
      "misleading": 88.6,
      "limited": 96.3,
      "unforeseen": 40.0,
      "costSeconds": 326.0,
      "costLow": 297.0,
      "costHigh": 357.0,
      "wrong": 17.8,
      "wrongLow": 11.2,
      "wrongHigh": 24.8
    }
  },
  {
    "model": "Maverick",
    "score": 78.9,
    "low": 77.0,
    "high": 81.0,
    "metrics": {
      "simple": 98.3,
      "double": 67.2,
      "intermittent": 64.4,
      "misleading": 65.2,
      "limited": 88.0,
      "unforeseen": 0.0,
      "costSeconds": 533.0,
      "costLow": 489.0,
      "costHigh": 575.0,
      "wrong": 40.3,
      "wrongLow": 36.3,
      "wrongHigh": 44.2
    }
  },
  {
    "model": "Qwen-3.7+",
    "score": 71.0,
    "low": 69.0,
    "high": 73.0,
    "metrics": {
      "simple": 86.1,
      "double": 63.0,
      "intermittent": 57.6,
      "misleading": 64.3,
      "limited": 77.4,
      "unforeseen": 0.0,
      "costSeconds": 697.0,
      "costLow": 645.0,
      "costHigh": 755.0,
      "wrong": 48.4,
      "wrongLow": 44.4,
      "wrongHigh": 52.4
    },
    "setting": "Reasoning disabled"
  },
  {
    "model": "GPT-4.1M",
    "score": 69.2,
    "low": 67.0,
    "high": 71.0,
    "metrics": {
      "simple": 93.8,
      "double": 60.2,
      "intermittent": 62.2,
      "misleading": 53.4,
      "limited": 68.7,
      "unforeseen": 0.0,
      "costSeconds": 580.0,
      "costLow": 532.0,
      "costHigh": 627.0,
      "wrong": 44.6,
      "wrongLow": 40.6,
      "wrongHigh": 48.7
    }
  },
  {
    "model": "Gem-2.5FL",
    "score": 66.8,
    "low": 65.0,
    "high": 68.0,
    "metrics": {
      "simple": 82.1,
      "double": 59.2,
      "intermittent": 52.6,
      "misleading": 68.8,
      "limited": 73.7,
      "unforeseen": 0.0,
      "costSeconds": 647.0,
      "costLow": 590.0,
      "costHigh": 705.0,
      "wrong": 45.9,
      "wrongLow": 41.3,
      "wrongHigh": 50.6
    },
    "setting": "Reasoning disabled"
  }
];
const board: Leaderboard = {
  "benchmark": "sequential-diagnosis-engineered-systems",
  "url": "https://arxiv.org/pdf/2612.22815#page=14",
  "feed": "https://arxiv.org/pdf/2612.22815",
  "terms": "Published results from Compagno et al., Tables 1, 2 and 10. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "aliases": {
    "Opus-4.8": "claude-opus-4-8",
    "Qwen-3.7+": "qwen3-7-plus",
    "Gem-3.5F": "gemini-3-5-flash",
    "Maverick": "llama-4-maverick",
    "GPT-4.1M": "gpt-4-1-mini",
    "Gem-2.5FL": "gemini-2-5-flash-lite-sep-2025"
  },
  "parts": {
    "simple": {
      "name": "Simple",
      "unit": "%",
      "group": "Fault type"
    },
    "double": {
      "name": "Double",
      "unit": "%",
      "group": "Fault type"
    },
    "intermittent": {
      "name": "Intermittent",
      "unit": "%",
      "group": "Fault type"
    },
    "misleading": {
      "name": "Misleading",
      "unit": "%",
      "group": "Fault type"
    },
    "limited": {
      "name": "Limited observability",
      "unit": "%",
      "group": "Fault type"
    },
    "unforeseen": {
      "name": "Unforeseen",
      "unit": "%",
      "group": "Fault type"
    }
  },
  "stats": {
    "costSeconds": {
      "name": "Mean simulated technician time",
      "unit": "seconds",
      "better": "lower"
    },
    "costLow": {
      "name": "Time lower bound",
      "unit": "seconds"
    },
    "costHigh": {
      "name": "Time upper bound",
      "unit": "seconds"
    },
    "wrong": {
      "name": "Wrong hypothesis rate",
      "unit": "%",
      "better": "lower"
    },
    "wrongLow": {
      "name": "Wrong hypothesis lower bound",
      "unit": "%"
    },
    "wrongHigh": {
      "name": "Wrong hypothesis upper bound",
      "unit": "%"
    }
  },
  fetch() {
    return paperChartRows(this.feed, '6ee373ae37a12aff8c1a54070ff8b2de94c7d49f7b3c660cc0b0fe92652a7da1', rows);
  },
};
export default board;
