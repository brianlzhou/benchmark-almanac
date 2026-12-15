// Li et al., SWE-Quant, Tables 2 and 3. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "Claude Fable 5.1",
    "score": 48.5,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 18170,
    "metrics": {
      "single": 57.1,
      "multi": 35.8,
      "portfolio": 36.4,
      "factor": 45.5,
      "backtest": 60.9,
      "econometrics": 73.7,
      "volatility": 42.9,
      "inputTokens": 1010000,
      "steps": 24.1,
      "seconds": 473.4,
      "cap": 15.5
    }
  },
  {
    "model": "Claude Opus 5.5",
    "score": 52.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 10380,
    "metrics": {
      "single": 60.5,
      "multi": 39.5,
      "portfolio": 36.4,
      "factor": 50.9,
      "backtest": 63.0,
      "econometrics": 78.9,
      "volatility": 57.1,
      "inputTokens": 450000,
      "steps": 15.2,
      "seconds": 352.8,
      "cap": 10.0
    }
  },
  {
    "model": "Claude Sonnet 5",
    "score": 40.5,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 21990,
    "metrics": {
      "single": 53.8,
      "multi": 21.0,
      "portfolio": 36.4,
      "factor": 32.7,
      "backtest": 47.8,
      "econometrics": 73.7,
      "volatility": 21.4,
      "inputTokens": 1400000,
      "steps": 33.9,
      "seconds": 530.7,
      "cap": 39.0
    }
  },
  {
    "model": "Claude Haiku 5.5",
    "score": 46.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 56350,
    "metrics": {
      "single": 58.0,
      "multi": 28.4,
      "portfolio": 30.3,
      "factor": 43.6,
      "backtest": 60.9,
      "econometrics": 78.9,
      "volatility": 35.7,
      "inputTokens": 2230000,
      "steps": 43.6,
      "seconds": 701.5,
      "cap": 66.0
    }
  },
  {
    "model": "GPT-6.2-Astra",
    "score": 53.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 4450,
    "metrics": {
      "single": 61.3,
      "multi": 40.7,
      "portfolio": 36.4,
      "factor": 52.7,
      "backtest": 65.2,
      "econometrics": 73.7,
      "volatility": 64.3,
      "inputTokens": 310000,
      "steps": 13.7,
      "seconds": 219.2,
      "cap": 3.5
    }
  },
  {
    "model": "GPT-6.2-Sol",
    "score": 53.5,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 7750,
    "metrics": {
      "single": 62.2,
      "multi": 40.7,
      "portfolio": 37.9,
      "factor": 50.9,
      "backtest": 67.4,
      "econometrics": 73.7,
      "volatility": 64.3,
      "inputTokens": 330000,
      "steps": 14.5,
      "seconds": 259.2,
      "cap": 1.0
    }
  },
  {
    "model": "GPT-5.6-Luna",
    "score": 45.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 3740,
    "metrics": {
      "single": 57.1,
      "multi": 27.2,
      "portfolio": 36.4,
      "factor": 38.2,
      "backtest": 58.7,
      "econometrics": 73.7,
      "volatility": 28.6,
      "inputTokens": 140000,
      "steps": 11.4,
      "seconds": 171.1,
      "cap": 0.0
    }
  },
  {
    "model": "Qwen3.8-Max",
    "score": 43.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 22060,
    "metrics": {
      "single": 55.5,
      "multi": 24.7,
      "portfolio": 31.8,
      "factor": 34.5,
      "backtest": 60.9,
      "econometrics": 78.9,
      "volatility": 21.4,
      "inputTokens": 970000,
      "steps": 44.1,
      "seconds": 850.1,
      "cap": 82.0
    }
  },
  {
    "model": "Qwen3.7-Max",
    "score": 38.5,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 16550,
    "metrics": {
      "single": 49.6,
      "multi": 22.2,
      "portfolio": 33.3,
      "factor": 25.5,
      "backtest": 47.8,
      "econometrics": 73.7,
      "volatility": 35.7,
      "inputTokens": 1060000,
      "steps": 39.4,
      "seconds": 363.4,
      "cap": 37.0
    }
  },
  {
    "model": "Qwen3.6-Plus",
    "score": 35.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 16810,
    "metrics": {
      "single": 46.2,
      "multi": 18.5,
      "portfolio": 21.2,
      "factor": 27.3,
      "backtest": 52.2,
      "econometrics": 73.7,
      "volatility": 21.4,
      "inputTokens": 1320000,
      "steps": 44.0,
      "seconds": 516.7,
      "cap": 60.5
    }
  },
  {
    "model": "Seed-2.1-Pro",
    "score": 44.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 17700,
    "metrics": {
      "single": 55.5,
      "multi": 27.2,
      "portfolio": 33.3,
      "factor": 36.4,
      "backtest": 63.0,
      "econometrics": 73.7,
      "volatility": 21.4,
      "inputTokens": 970000,
      "steps": 35.1,
      "seconds": 831.2,
      "cap": 60.5
    }
  },
  {
    "model": "Seed-2.1-Turbo",
    "score": 41.5,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 14500,
    "metrics": {
      "single": 52.1,
      "multi": 25.9,
      "portfolio": 30.3,
      "factor": 30.9,
      "backtest": 58.7,
      "econometrics": 78.9,
      "volatility": 28.6,
      "inputTokens": 740000,
      "steps": 34.3,
      "seconds": 741.8,
      "cap": 35.5
    }
  },
  {
    "model": "Seed-2.1-Lite",
    "score": 40.0,
    "setting": "50 steps, 1,200 s",
    "open": false,
    "trials": 1,
    "tokens": 16040,
    "metrics": {
      "single": 52.9,
      "multi": 21.0,
      "portfolio": 30.3,
      "factor": 30.9,
      "backtest": 54.3,
      "econometrics": 73.7,
      "volatility": 28.6,
      "inputTokens": 880000,
      "steps": 39.9,
      "seconds": 680.4,
      "cap": 55.0
    }
  },
  {
    "model": "DeepSeek-V4.1-Flash",
    "score": 47.5,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 20330,
    "metrics": {
      "single": 58.0,
      "multi": 32.1,
      "portfolio": 34.8,
      "factor": 41.8,
      "backtest": 65.2,
      "econometrics": 78.9,
      "volatility": 28.6,
      "inputTokens": 1150000,
      "steps": 35.5,
      "seconds": 665.9,
      "cap": 48.5
    }
  },
  {
    "model": "MiniMax-M4",
    "score": 44.5,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 32670,
    "metrics": {
      "single": 58.8,
      "multi": 23.5,
      "portfolio": 33.3,
      "factor": 34.5,
      "backtest": 60.9,
      "econometrics": 78.9,
      "volatility": 35.7,
      "inputTokens": 1260000,
      "steps": 44.6,
      "seconds": 646.1,
      "cap": 74.0
    }
  },
  {
    "model": "Kimi-K3.1-Pro",
    "score": 43.5,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 18290,
    "metrics": {
      "single": 56.3,
      "multi": 24.7,
      "portfolio": 31.8,
      "factor": 38.2,
      "backtest": 58.7,
      "econometrics": 73.7,
      "volatility": 28.6,
      "inputTokens": 850000,
      "steps": 26.5,
      "seconds": 844.7,
      "cap": 49.0
    }
  },
  {
    "model": "GLM-5.2",
    "score": 41.5,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 27830,
    "metrics": {
      "single": 53.8,
      "multi": 23.5,
      "portfolio": 27.3,
      "factor": 32.7,
      "backtest": 58.7,
      "econometrics": 73.7,
      "volatility": 42.9,
      "inputTokens": 1370000,
      "steps": 43.2,
      "seconds": 718.0,
      "cap": 66.0
    }
  },
  {
    "model": "Qwen3.6-35B-A3B",
    "score": 33.0,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 16490,
    "metrics": {
      "single": 45.4,
      "multi": 14.8,
      "portfolio": 22.7,
      "factor": 20.0,
      "backtest": 50.0,
      "econometrics": 78.9,
      "volatility": 14.3,
      "inputTokens": 1380000,
      "steps": 44.9,
      "seconds": 229.3,
      "cap": 62.5
    }
  },
  {
    "model": "Qwen3.5-27B-A3B",
    "score": 31.0,
    "setting": "50 steps, 1,200 s",
    "open": true,
    "trials": 1,
    "tokens": 17390,
    "metrics": {
      "single": 42.9,
      "multi": 13.6,
      "portfolio": 19.7,
      "factor": 21.8,
      "backtest": 47.8,
      "econometrics": 68.4,
      "volatility": 14.3,
      "inputTokens": 1240000,
      "steps": 44.1,
      "seconds": 255.1,
      "cap": 62.5
    }
  }
];
const board: Leaderboard = {
  "benchmark": "swe-quant",
  "url": "https://arxiv.org/pdf/2612.21946#page=6",
  "feed": "https://arxiv.org/pdf/2612.21946",
  "terms": "Published results from Li et al., SWE-Quant, Tables 2 and 3. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "aliases": {
    "Seed-2.1-Turbo": "doubao-seed-2-1-turbo"
  },
  "parts": {
    "single": {
      "name": "Single-file",
      "unit": "%",
      "group": "Patch"
    },
    "multi": {
      "name": "Multi-file",
      "unit": "%",
      "group": "Patch"
    },
    "portfolio": {
      "name": "Portfolio optimization",
      "unit": "%",
      "group": "Quantitative pillar"
    },
    "factor": {
      "name": "Factor modeling and attribution",
      "unit": "%",
      "group": "Quantitative pillar"
    },
    "backtest": {
      "name": "Backtesting and execution",
      "unit": "%",
      "group": "Quantitative pillar"
    },
    "econometrics": {
      "name": "Econometrics",
      "unit": "%",
      "group": "Quantitative pillar"
    },
    "volatility": {
      "name": "Stochastic volatility and PDEs",
      "unit": "%",
      "group": "Quantitative pillar"
    }
  },
  "stats": {
    "inputTokens": {
      "name": "Mean input tokens per task",
      "unit": "tokens",
      "better": "lower"
    },
    "steps": {
      "name": "Mean steps",
      "unit": "count",
      "better": "lower"
    },
    "seconds": {
      "name": "Mean time per task",
      "unit": "seconds",
      "better": "lower"
    },
    "cap": {
      "name": "Reached the step or time limit",
      "unit": "%",
      "better": "lower"
    }
  },
  fetch() {
    return paperChartRows(this.feed, 'ae5ff4753c18f9223f544a62de7b1853b365e172beff5e6d1becff6dc7662ed2', rows);
  },
};
export default board;
