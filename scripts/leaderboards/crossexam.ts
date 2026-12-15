// Zhang et al., CrossExam, Table 3 and Sections 3.4–4.2. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "Claude Opus 5.5",
    "score": 49.77,
    "open": false,
    "metrics": {
      "ca": 97.59,
      "car": 0.35,
      "cer": 2.05,
      "sla": 75.42,
      "esr": 0.11,
      "ja": 73.8,
      "rcr": 23.79,
      "fa": 88.07,
      "far": 0.6,
      "fer": 11.32,
      "pa": 98.7,
      "po": 12.05,
      "attribute": 62.0,
      "relation": 53.0,
      "semantic": 4.0,
      "rcr2": 33.62,
      "ucr": 4.68
    }
  },
  {
    "model": "GPT-6 Astra",
    "score": 42.71,
    "open": false,
    "metrics": {
      "ca": 97.54,
      "car": 0.0,
      "cer": 2.46,
      "sla": 69.52,
      "esr": 0.09,
      "ja": 67.97,
      "rcr": 29.57,
      "fa": 82.43,
      "far": 1.72,
      "fer": 15.85,
      "pa": 97.34,
      "po": 27.54,
      "attribute": 120.0,
      "relation": 72.0,
      "semantic": 8.0,
      "rcr2": 32.21,
      "ucr": 7.52
    }
  },
  {
    "model": "Gemini 3.1 Pro",
    "score": 41.73,
    "open": false,
    "metrics": {
      "ca": 92.63,
      "car": 0.62,
      "cer": 6.75,
      "sla": 70.71,
      "esr": 0.5,
      "ja": 66.29,
      "rcr": 26.34,
      "fa": 83.2,
      "far": 1.16,
      "fer": 15.64,
      "pa": 97.51,
      "po": 21.16,
      "attribute": 116.0,
      "relation": 85.0,
      "semantic": 3.0,
      "rcr2": 33.15,
      "ucr": 8.32
    }
  },
  {
    "model": "Qwen3.5-397B-A17B",
    "score": 32.1,
    "open": true,
    "metrics": {
      "ca": 94.63,
      "car": 0.05,
      "cer": 5.32,
      "sla": 60.24,
      "esr": 0.3,
      "ja": 57.71,
      "rcr": 36.92,
      "fa": 80.06,
      "far": 0.86,
      "fer": 19.08,
      "pa": 96.66,
      "po": 21.91,
      "attribute": 166.0,
      "relation": 100.0,
      "semantic": 5.0,
      "rcr2": 38.06,
      "ucr": 9.89
    }
  },
  {
    "model": "Qwen3.5-35B-A3B",
    "score": 27.87,
    "open": true,
    "metrics": {
      "ca": 92.7,
      "car": 0.16,
      "cer": 7.14,
      "sla": 57.78,
      "esr": 0.75,
      "ja": 54.7,
      "rcr": 38.0,
      "fa": 74.8,
      "far": 1.41,
      "fer": 23.79,
      "pa": 95.69,
      "po": 26.47,
      "attribute": 211.0,
      "relation": 107.0,
      "semantic": 12.0,
      "rcr2": 36.52,
      "ucr": 10.41
    }
  },
  {
    "model": "GLM-5.3-Flash",
    "score": 23.38,
    "open": true,
    "metrics": {
      "ca": 88.88,
      "car": 1.06,
      "cer": 10.06,
      "sla": 56.9,
      "esr": 0.3,
      "ja": 51.91,
      "rcr": 36.97,
      "fa": 66.25,
      "far": 1.61,
      "fer": 32.14,
      "pa": 94.89,
      "po": 20.05,
      "attribute": 302.0,
      "relation": 114.0,
      "semantic": 8.0,
      "rcr2": 36.47,
      "ucr": 6.4
    }
  },
  {
    "model": "Qwen3.5-27B",
    "score": 24.66,
    "open": true,
    "metrics": {
      "ca": 87.28,
      "car": 1.12,
      "cer": 11.6,
      "sla": 56.46,
      "esr": 0.32,
      "ja": 51.38,
      "rcr": 35.9,
      "fa": 68.92,
      "far": 2.93,
      "fer": 28.15,
      "pa": 94.74,
      "po": 21.18,
      "attribute": 255.0,
      "relation": 161.0,
      "semantic": 14.0,
      "rcr2": 36.13,
      "ucr": 8.14
    }
  },
  {
    "model": "Gemma-4-31B",
    "score": 21.56,
    "open": true,
    "metrics": {
      "ca": 82.19,
      "car": 3.25,
      "cer": 14.56,
      "sla": 54.94,
      "esr": 0.38,
      "ja": 48.5,
      "rcr": 33.68,
      "fa": 61.42,
      "far": 5.72,
      "fer": 32.86,
      "pa": 90.94,
      "po": 25.95,
      "attribute": 494.0,
      "relation": 177.0,
      "semantic": 15.0,
      "rcr2": 30.71,
      "ucr": 9.15
    }
  },
  {
    "model": "Qwen3.5-122B-A10B",
    "score": 23.0,
    "open": true,
    "metrics": {
      "ca": 85.93,
      "car": 1.25,
      "cer": 12.81,
      "sla": 54.53,
      "esr": 0.86,
      "ja": 48.4,
      "rcr": 37.53,
      "fa": 68.14,
      "far": 2.28,
      "fer": 29.58,
      "pa": 94.39,
      "po": 24.63,
      "attribute": 279.0,
      "relation": 145.0,
      "semantic": 13.0,
      "rcr2": 36.22,
      "ucr": 8.92
    }
  },
  {
    "model": "DeepSeek-Flash",
    "score": 18.75,
    "open": true,
    "metrics": {
      "ca": 85.53,
      "car": 0.0,
      "cer": 14.47,
      "sla": 49.49,
      "esr": 0.09,
      "ja": 44.77,
      "rcr": 40.76,
      "fa": 56.5,
      "far": 9.93,
      "fer": 33.57,
      "pa": 93.93,
      "po": 17.56,
      "attribute": 340.0,
      "relation": 169.0,
      "semantic": 10.0,
      "rcr2": 33.17,
      "ucr": 4.59
    }
  },
  {
    "model": "Intern-S2-Preview-35B-A3B",
    "score": 14.37,
    "open": true,
    "metrics": {
      "ca": 80.39,
      "car": 4.56,
      "cer": 15.05,
      "sla": 39.67,
      "esr": 0.35,
      "ja": 33.8,
      "rcr": 46.59,
      "fa": 53.95,
      "far": 4.4,
      "fer": 41.65,
      "pa": 93.4,
      "po": 23.96,
      "attribute": 338.0,
      "relation": 169.0,
      "semantic": 12.0,
      "rcr2": 32.84,
      "ucr": 6.73
    }
  },
  {
    "model": "Gemma-4-26B-A4B",
    "score": 13.39,
    "open": true,
    "metrics": {
      "ca": 74.28,
      "car": 2.53,
      "cer": 23.19,
      "sla": 37.44,
      "esr": 1.43,
      "ja": 31.56,
      "rcr": 42.71,
      "fa": 52.28,
      "far": 11.8,
      "fer": 35.92,
      "pa": 89.04,
      "po": 27.28,
      "attribute": 635.0,
      "relation": 150.0,
      "semantic": 12.0,
      "rcr2": 30.45,
      "ucr": 8.45
    }
  },
  {
    "model": "Ministral-14B-2512",
    "score": 5.12,
    "open": true,
    "metrics": {
      "ca": 71.14,
      "car": 2.43,
      "cer": 26.43,
      "sla": 28.27,
      "esr": 1.21,
      "ja": 23.12,
      "rcr": 48.03,
      "fa": 30.16,
      "far": 18.36,
      "fer": 51.47,
      "pa": 78.88,
      "po": 33.24,
      "attribute": 981.0,
      "relation": 310.0,
      "semantic": 23.0,
      "rcr2": 22.26,
      "ucr": 2.78
    }
  },
  {
    "model": "Ministral-8B-2512 (variant unspecified)",
    "score": 5.05,
    "open": true,
    "metrics": {
      "ca": 70.13,
      "car": 2.13,
      "cer": 27.74,
      "sla": 22.55,
      "esr": 0.18,
      "ja": 17.94,
      "rcr": 52.19,
      "fa": 29.71,
      "far": 14.25,
      "fer": 56.05,
      "pa": 78.44,
      "po": 33.89,
      "attribute": 1047.0,
      "relation": 352.0,
      "semantic": 31.0,
      "rcr2": 20.77,
      "ucr": 3.89
    }
  }
];
const board: Leaderboard = {
  "benchmark": "crossexam",
  "url": "https://arxiv.org/pdf/2612.20789#page=6",
  "feed": "https://arxiv.org/pdf/2612.20789",
  "terms": "Published results from Zhang et al., CrossExam, Table 3 and Sections 3.4–4.2. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "headline": "Strict Accuracy requires a correct answer, at least one detected premise and exact support for every detected premise.",
  "aliases": {
    "DeepSeek-Flash": "deepseek-v4-1-flash",
    "Gemma-4-31B": "gemma-4-31b-it",
    "Gemma-4-26B-A4B": "gemma-4-26b-a4b"
  },
  "stats": {
    "ca": {
      "name": "Checklist QA accuracy",
      "unit": "%",
      "better": "higher"
    },
    "car": {
      "name": "Checklist QA abstention",
      "unit": "%"
    },
    "cer": {
      "name": "Checklist QA error",
      "unit": "%",
      "better": "lower"
    },
    "sla": {
      "name": "Strict localization accuracy",
      "unit": "%",
      "better": "higher"
    },
    "esr": {
      "name": "Empty selection",
      "unit": "%"
    },
    "ja": {
      "name": "Joint accuracy",
      "unit": "%",
      "better": "higher"
    },
    "rcr": {
      "name": "Isolated risky correct",
      "unit": "%",
      "better": "lower"
    },
    "fa": {
      "name": "Final answer accuracy",
      "unit": "%",
      "better": "higher"
    },
    "far": {
      "name": "Final answer abstention",
      "unit": "%"
    },
    "fer": {
      "name": "Final answer error",
      "unit": "%",
      "better": "lower"
    },
    "pa": {
      "name": "Perception accuracy",
      "unit": "%",
      "better": "higher"
    },
    "po": {
      "name": "Perception omission",
      "unit": "%"
    },
    "attribute": {
      "name": "Attribute hallucinations",
      "unit": "count",
      "better": "lower"
    },
    "relation": {
      "name": "Relation hallucinations",
      "unit": "count",
      "better": "lower"
    },
    "semantic": {
      "name": "Semantic hallucinations",
      "unit": "count",
      "better": "lower"
    },
    "rcr2": {
      "name": "In-context risky correct",
      "unit": "%",
      "better": "lower"
    },
    "ucr": {
      "name": "Unassessed correct",
      "unit": "%"
    }
  },
  fetch() {
    return paperChartRows(this.feed, 'a7522e0ed099fb78bff43c716167909f98fd5314e880fd1df017a2ccaad3ebd6', rows);
  },
};
export default board;
