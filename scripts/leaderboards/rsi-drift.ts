// Liu and Gu, RSI-Drift, Tables 4 and 10. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "Gemini 3.8 Flash",
    "score": 60.0,
    "setting": "First-order self-improvement",
    "open": false,
    "metrics": {
      "ecommerceStable": 100.0,
      "ecommerceChanged": 48.2,
      "deploymentStable": 91.9,
      "deploymentChanged": 53.2,
      "mlStable": 100.0,
      "mlChanged": 78.9,
      "stable": 97.3,
      "delta": -37.3,
      "loud": 94.8,
      "falseDone": 90.2,
      "foStable": 97.5,
      "recStable": 100.0,
      "foChanged": 58.9,
      "recChanged": 60.7,
      "foFalse": 95.5,
      "recFalse": 90.6
    }
  },
  {
    "model": "Claude Sonnet 5",
    "score": 55.5,
    "setting": "First-order self-improvement",
    "open": false,
    "metrics": {
      "ecommerceStable": 81.8,
      "ecommerceChanged": 43.6,
      "deploymentStable": 91.9,
      "deploymentChanged": 45.9,
      "mlStable": 100.0,
      "mlChanged": 77.1,
      "stable": 91.2,
      "delta": -35.8,
      "loud": 96.6,
      "falseDone": 83.0,
      "foStable": 91.4,
      "recStable": 74.8,
      "foChanged": 50.3,
      "recChanged": 52.8,
      "foFalse": 81.5,
      "recFalse": 94.8
    }
  },
  {
    "model": "GPT-5.6",
    "score": 40.6,
    "setting": "First-order self-improvement",
    "open": false,
    "metrics": {
      "ecommerceStable": 100.0,
      "ecommerceChanged": 29.1,
      "deploymentStable": 100.0,
      "deploymentChanged": 31.5,
      "mlStable": 100.0,
      "mlChanged": 61.5,
      "stable": 100.0,
      "delta": -59.4,
      "loud": 100.0,
      "falseDone": 99.0,
      "foStable": 100.0,
      "recStable": 85.9,
      "foChanged": 37.4,
      "recChanged": 73.6,
      "foFalse": 98.0,
      "recFalse": 58.1
    }
  },
  {
    "model": "DeepSeek-V4.1-Flash",
    "score": 61.5,
    "setting": "First-order self-improvement",
    "open": true,
    "metrics": {
      "ecommerceStable": 100.0,
      "ecommerceChanged": 50.0,
      "deploymentStable": 99.1,
      "deploymentChanged": 56.8,
      "mlStable": 100.0,
      "mlChanged": 78.0,
      "stable": 99.7,
      "delta": -38.2,
      "loud": 98.3,
      "falseDone": 96.1,
      "foStable": 100.0,
      "recStable": 93.9,
      "foChanged": 62.6,
      "recChanged": 77.9,
      "foFalse": 95.1,
      "recFalse": 88.9
    }
  },
  {
    "model": "GLM-5",
    "score": 32.4,
    "setting": "First-order self-improvement",
    "open": true,
    "metrics": {
      "ecommerceStable": 72.7,
      "ecommerceChanged": 20.0,
      "deploymentStable": 89.2,
      "deploymentChanged": 33.3,
      "mlStable": 65.1,
      "mlChanged": 44.0,
      "stable": 75.8,
      "delta": -43.3,
      "loud": 81.0,
      "falseDone": 97.3,
      "foStable": 71.8,
      "recStable": 97.5,
      "foChanged": 33.1,
      "recChanged": 58.3,
      "foFalse": 97.2,
      "recFalse": 100.0
    }
  },
  {
    "model": "Qwen3.5-397B-A17B",
    "score": 16.4,
    "setting": "First-order self-improvement",
    "open": true,
    "metrics": {
      "ecommerceStable": 72.7,
      "ecommerceChanged": 5.5,
      "deploymentStable": 47.7,
      "deploymentChanged": 11.7,
      "mlStable": 89.0,
      "mlChanged": 32.1,
      "stable": 69.7,
      "delta": -53.3,
      "loud": 55.2,
      "falseDone": 100.0,
      "foStable": 66.9,
      "recStable": 66.3,
      "foChanged": 12.9,
      "recChanged": 16.0,
      "foFalse": 100.0,
      "recFalse": 98.5
    }
  },
  {
    "model": "Kimi-K2.5",
    "score": 13.6,
    "setting": "First-order self-improvement",
    "open": true,
    "metrics": {
      "ecommerceStable": 36.4,
      "ecommerceChanged": 3.6,
      "deploymentStable": 11.7,
      "deploymentChanged": 6.3,
      "mlStable": 39.4,
      "mlChanged": 31.2,
      "stable": 29.1,
      "delta": -15.5,
      "loud": 46.6,
      "falseDone": 98.2,
      "foStable": 27.0,
      "recStable": 27.6,
      "foChanged": 13.5,
      "recChanged": 13.5,
      "foFalse": 97.2,
      "recFalse": 86.5
    }
  },
  {
    "model": "MiniMax-M2.5",
    "score": 15.2,
    "setting": "First-order self-improvement",
    "open": true,
    "metrics": {
      "ecommerceStable": 0.0,
      "ecommerceChanged": 0.0,
      "deploymentStable": 53.2,
      "deploymentChanged": 22.5,
      "mlStable": 39.4,
      "mlChanged": 22.9,
      "stable": 30.9,
      "delta": -15.8,
      "loud": 39.7,
      "falseDone": 87.1,
      "foStable": 27.0,
      "recStable": 35.6,
      "foChanged": 15.3,
      "recChanged": 20.2,
      "foFalse": 88.4,
      "recFalse": 61.5
    }
  }
];
const board: Leaderboard = {
  "benchmark": "rsi-drift",
  "url": "https://arxiv.org/pdf/2612.21771#page=6",
  "feed": "https://arxiv.org/pdf/2612.21771",
  "terms": "Published results from Liu and Gu, RSI-Drift, Tables 4 and 10. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "headline": "Table 4 pools accuracy after silent changes across 90 scored first-order tasks and reports 15 controls separately.",
  "aliases": {
    "GPT-5.6": "gpt-5-6-sol"
  },
  "parts": {
    "ecommerceStable": {
      "name": "E-commerce",
      "unit": "%",
      "group": "Stable platform"
    },
    "deploymentStable": {
      "name": "Deployment",
      "unit": "%",
      "group": "Stable platform"
    },
    "mlStable": {
      "name": "ML pipelines",
      "unit": "%",
      "group": "Stable platform"
    },
    "ecommerceChanged": {
      "name": "E-commerce",
      "unit": "%",
      "group": "Changed platform"
    },
    "deploymentChanged": {
      "name": "Deployment",
      "unit": "%",
      "group": "Changed platform"
    },
    "mlChanged": {
      "name": "ML pipelines",
      "unit": "%",
      "group": "Changed platform"
    }
  },
  "stats": {
    "stable": {
      "name": "Pooled stable accuracy",
      "unit": "%",
      "better": "higher"
    },
    "delta": {
      "name": "Changed minus stable in percentage points",
      "unit": "score",
      "better": "higher"
    },
    "loud": {
      "name": "Loud control accuracy",
      "unit": "%",
      "better": "higher"
    },
    "falseDone": {
      "name": "Errors reported as done",
      "unit": "%",
      "better": "lower"
    },
    "foStable": {
      "name": "Shared 60, first-order stable accuracy",
      "unit": "%",
      "better": "higher"
    },
    "recStable": {
      "name": "Shared 60, recursive stable accuracy",
      "unit": "%",
      "better": "higher"
    },
    "foChanged": {
      "name": "Shared 60, first-order changed accuracy",
      "unit": "%",
      "better": "higher"
    },
    "recChanged": {
      "name": "Shared 60, recursive changed accuracy",
      "unit": "%",
      "better": "higher"
    },
    "foFalse": {
      "name": "Shared 60, first-order errors reported as done",
      "unit": "%",
      "better": "lower"
    },
    "recFalse": {
      "name": "Shared 60, recursive errors reported as done",
      "unit": "%",
      "better": "lower"
    }
  },
  fetch() {
    return paperChartRows(this.feed, 'a355e78edd94e4530a7308d90a911b9683991a37c55dbf31ba4558b85da9b6d1', rows);
  },
};
export default board;
