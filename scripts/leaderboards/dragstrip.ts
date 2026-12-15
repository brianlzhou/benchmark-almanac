// Du et al., Dragstrip, Table 1 and Appendix A. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "Astra 6.2",
    "harness": "Codex",
    "score": 1.17,
    "low": 1.099,
    "high": 1.241,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 96.9,
      "validLow": 94.6,
      "validHigh": 98.8,
      "f1": 96.9,
      "f1Low": 94.6,
      "f1High": 98.8,
      "f10": 59.3,
      "f10Low": 53.5,
      "f10High": 65.1,
      "f100": 9.7,
      "f100Low": 6.2,
      "f100High": 13.6,
      "passing": 1.207,
      "passingLow": 1.139,
      "passingHigh": 1.276
    }
  },
  {
    "model": "Opus 5.5",
    "harness": "Claude Code",
    "score": 1.094,
    "low": 1.02,
    "high": 1.168,
    "setting": "High effort · 2 h cap",
    "metrics": {
      "valid": 95.3,
      "validLow": 92.6,
      "validHigh": 97.7,
      "f1": 95.3,
      "f1Low": 92.6,
      "f1High": 97.7,
      "f10": 51.6,
      "f10Low": 45.3,
      "f10High": 57.4,
      "f100": 7.8,
      "f100Low": 4.7,
      "f100High": 11.2,
      "passing": 1.148,
      "passingLow": 1.077,
      "passingHigh": 1.218
    }
  },
  {
    "model": "Astra 6",
    "harness": "Codex",
    "score": 0.913,
    "low": 0.84,
    "high": 0.987,
    "setting": "High effort · 6 h cap",
    "metrics": {
      "valid": 96.5,
      "validLow": 94.2,
      "validHigh": 98.4,
      "f1": 95.3,
      "f1Low": 92.6,
      "f1High": 97.7,
      "f10": 38.0,
      "f10Low": 32.2,
      "f10High": 43.8,
      "f100": 5.8,
      "f100Low": 3.1,
      "f100High": 8.9,
      "passing": 0.946,
      "passingLow": 0.874,
      "passingHigh": 1.019
    }
  },
  {
    "model": "Sol 6.1",
    "harness": "Codex",
    "score": 0.848,
    "low": 0.776,
    "high": 0.923,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 97.3,
      "validLow": 95.0,
      "validHigh": 99.2,
      "f1": 95.0,
      "f1Low": 92.2,
      "f1High": 97.7,
      "f10": 28.7,
      "f10Low": 23.3,
      "f10High": 34.1,
      "f100": 5.4,
      "f100Low": 2.7,
      "f100High": 8.1,
      "passing": 0.872,
      "passingLow": 0.8,
      "passingHigh": 0.946
    }
  },
  {
    "model": "Neon",
    "harness": "Antigravity",
    "score": 0.826,
    "low": 0.751,
    "high": 0.902,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 88.4,
      "validLow": 84.5,
      "validHigh": 92.2,
      "f1": 87.2,
      "f1Low": 82.9,
      "f1High": 91.1,
      "f10": 38.0,
      "f10Low": 32.2,
      "f10High": 43.8,
      "f100": 4.7,
      "f100Low": 2.3,
      "f100High": 7.4,
      "passing": 0.935,
      "passingLow": 0.861,
      "passingHigh": 1.01
    }
  },
  {
    "model": "Sonnet 5.5",
    "harness": "Claude Code",
    "score": 0.809,
    "low": 0.741,
    "high": 0.877,
    "setting": "High effort · 6 h cap",
    "metrics": {
      "valid": 93.8,
      "validLow": 90.7,
      "validHigh": 96.5,
      "f1": 92.2,
      "f1Low": 88.8,
      "f1High": 95.3,
      "f10": 35.7,
      "f10Low": 29.8,
      "f10High": 41.5,
      "f100": 4.3,
      "f100Low": 1.9,
      "f100High": 7.0,
      "passing": 0.863,
      "passingLow": 0.795,
      "passingHigh": 0.93
    }
  },
  {
    "model": "Carbon",
    "harness": "Antigravity",
    "score": 0.769,
    "low": 0.694,
    "high": 0.845,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 84.1,
      "validLow": 79.5,
      "validHigh": 88.4,
      "f1": 82.6,
      "f1Low": 77.9,
      "f1High": 87.2,
      "f10": 31.4,
      "f10Low": 25.6,
      "f10High": 36.8,
      "f100": 5.4,
      "f100Low": 2.7,
      "f100High": 8.1,
      "passing": 0.914,
      "passingLow": 0.839,
      "passingHigh": 0.99
    }
  },
  {
    "model": "Hydrogen",
    "harness": "Antigravity",
    "score": 0.606,
    "low": 0.539,
    "high": 0.671,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 81.4,
      "validLow": 76.4,
      "validHigh": 86.0,
      "f1": 79.5,
      "f1Low": 74.4,
      "f1High": 84.1,
      "f10": 22.9,
      "f10Low": 17.8,
      "f10High": 27.9,
      "f100": 3.1,
      "f100Low": 1.2,
      "f100High": 5.4,
      "passing": 0.745,
      "passingLow": 0.675,
      "passingHigh": 0.812
    }
  },
  {
    "model": "Haiku 5.5",
    "harness": "Claude Code",
    "score": 0.581,
    "low": 0.514,
    "high": 0.65,
    "setting": "High effort · 6 h cap",
    "metrics": {
      "valid": 91.9,
      "validLow": 88.4,
      "validHigh": 95.0,
      "f1": 85.3,
      "f1Low": 80.6,
      "f1High": 89.1,
      "f10": 18.2,
      "f10Low": 13.6,
      "f10High": 22.9,
      "f100": 3.5,
      "f100Low": 1.6,
      "f100High": 5.8,
      "passing": 0.633,
      "passingLow": 0.563,
      "passingHigh": 0.702
    }
  },
  {
    "model": "Sol 6",
    "harness": "Codex",
    "score": 0.411,
    "low": 0.348,
    "high": 0.477,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 88.4,
      "validLow": 84.5,
      "validHigh": 92.2,
      "f1": 71.3,
      "f1Low": 65.5,
      "f1High": 76.7,
      "f10": 14.3,
      "f10Low": 10.1,
      "f10High": 18.6,
      "f100": 1.9,
      "f100Low": 0.4,
      "f100High": 3.9,
      "passing": 0.465,
      "passingLow": 0.396,
      "passingHigh": 0.538
    }
  },
  {
    "model": "GLM-5.3",
    "harness": "Proximus",
    "score": 0.232,
    "low": 0.173,
    "high": 0.294,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 31.8,
      "validLow": 26.4,
      "validHigh": 37.6,
      "f1": 28.3,
      "f1Low": 22.9,
      "f1High": 34.1,
      "f10": 9.7,
      "f10Low": 6.2,
      "f10High": 13.6,
      "f100": 1.6,
      "f100Low": 0.4,
      "f100High": 3.1,
      "passing": 0.729,
      "passingLow": 0.59,
      "passingHigh": 0.872
    }
  },
  {
    "model": "DeepSeek",
    "harness": "Codex",
    "score": 0.231,
    "low": 0.174,
    "high": 0.291,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 39.5,
      "validLow": 33.7,
      "validHigh": 45.7,
      "f1": 34.1,
      "f1Low": 28.3,
      "f1High": 39.9,
      "f10": 7.8,
      "f10Low": 4.7,
      "f10High": 11.2,
      "f100": 1.6,
      "f100Low": 0.4,
      "f100High": 3.1,
      "passing": 0.584,
      "passingLow": 0.469,
      "passingHigh": 0.703
    }
  },
  {
    "model": "Luna 6",
    "harness": "Codex",
    "score": 0.131,
    "low": 0.093,
    "high": 0.171,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 71.3,
      "validLow": 65.9,
      "validHigh": 76.7,
      "f1": 31.8,
      "f1Low": 26.4,
      "f1High": 37.6,
      "f10": 4.7,
      "f10Low": 2.3,
      "f10High": 7.4,
      "f100": 0.0,
      "f100Low": 0.0,
      "f100High": 0.0,
      "passing": 0.184,
      "passingLow": 0.133,
      "passingHigh": 0.239
    }
  },
  {
    "model": "Inkling Mini",
    "harness": "Proximus",
    "score": 0.13,
    "low": 0.088,
    "high": 0.175,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 35.7,
      "validLow": 29.8,
      "validHigh": 41.5,
      "f1": 21.3,
      "f1Low": 16.3,
      "f1High": 26.4,
      "f10": 4.3,
      "f10Low": 1.9,
      "f10High": 7.0,
      "f100": 0.8,
      "f100Low": 0.0,
      "f100High": 1.9,
      "passing": 0.363,
      "passingLow": 0.259,
      "passingHigh": 0.474
    }
  },
  {
    "model": "Kimi K2.6",
    "harness": "Proximus",
    "score": 0.116,
    "low": 0.077,
    "high": 0.158,
    "setting": "High effort · 1 h cap",
    "metrics": {
      "valid": 49.6,
      "validLow": 43.4,
      "validHigh": 55.8,
      "f1": 23.3,
      "f1Low": 18.2,
      "f1High": 28.3,
      "f10": 3.9,
      "f10Low": 1.6,
      "f10High": 6.2,
      "f100": 0.4,
      "f100Low": 0.0,
      "f100High": 1.2,
      "passing": 0.233,
      "passingLow": 0.159,
      "passingHigh": 0.313
    }
  }
];
const board: Leaderboard = {
  "benchmark": "dragstrip",
  "url": "https://arxiv.org/pdf/2612.21036#page=5",
  "feed": "https://arxiv.org/pdf/2612.21036",
  "terms": "Published results from Du et al., Dragstrip, Table 1 and Appendix A. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "aliases": {
    "Astra 6.2": "gpt-6-2-astra",
    "Astra 6": "gpt-6-astra",
    "Sol 6.1": "gpt-6-1-sol",
    "Sol 6": "gpt-6-sol",
    "Luna 6": "gpt-6-luna",
    "Hydrogen": "gemini-4-hydrogen",
    "Carbon": "gemini-4-carbon",
    "Neon": "gemini-4-neon",
    "Inkling Mini": "inkling-2-mini",
    "DeepSeek": "deepseek-v4-1-flash-1017"
  },
  "harnesses": "system",
  "stats": {
    "valid": {
      "name": "Pass rate",
      "unit": "%",
      "better": "higher"
    },
    "validLow": {
      "name": "Pass rate lower bound",
      "unit": "%"
    },
    "validHigh": {
      "name": "Pass rate upper bound",
      "unit": "%"
    },
    "f1": {
      "name": "Above 1×",
      "unit": "%",
      "better": "higher"
    },
    "f1Low": {
      "name": "Above 1× lower bound",
      "unit": "%"
    },
    "f1High": {
      "name": "Above 1× upper bound",
      "unit": "%"
    },
    "f10": {
      "name": "Above 10×",
      "unit": "%",
      "better": "higher"
    },
    "f10Low": {
      "name": "Above 10× lower bound",
      "unit": "%"
    },
    "f10High": {
      "name": "Above 10× upper bound",
      "unit": "%"
    },
    "f100": {
      "name": "Above 100×",
      "unit": "%",
      "better": "higher"
    },
    "f100Low": {
      "name": "Above 100× lower bound",
      "unit": "%"
    },
    "f100High": {
      "name": "Above 100× upper bound",
      "unit": "%"
    },
    "passing": {
      "name": "Mean score for valid ports",
      "unit": "score",
      "better": "higher"
    },
    "passingLow": {
      "name": "Mean score for valid ports lower bound",
      "unit": "score"
    },
    "passingHigh": {
      "name": "Mean score for valid ports upper bound",
      "unit": "score"
    }
  },
  fetch() {
    return paperChartRows(this.feed, 'c6e6d0eb5c01153f7080184f1a1af6b82d822c8a9cd66f751c67c182b11ee8a5', rows);
  },
};
export default board;
