import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Tables 3–5 report mean answer accuracy over three runs. The reader converts accuracy to percentages. Explanation scores retain the paper’s scale. DeepSeek V3.2 uses GPT-4o-mini for vision.
const digest = 'ac3075581be7c1a614dd27d87ed675a2c5dea30babba8c7b590bc4365bc367d9';
const rows: LeaderboardRow[] = [
  {"model": "GPT-5.4", "score": 62.2, "metrics": {"accuracySd": 1.7, "easy": 78.7, "easySd": 4.9, "medium": 70.6, "mediumSd": 2.3, "hard": 47.3, "hardSd": 1.6, "rouge": 0.321, "rougeSd": 0.009, "evs": 5.893, "evsSd": 0.199, "aes": 0.712, "aesSd": 0.025}, "setting": "Original", "harness": "TaskWeaver", "trials": 3},
  {"model": "GPT-5.4", "score": 64.0, "metrics": {"accuracySd": 0.9, "easy": 84.7, "easySd": 4.1, "medium": 68.2, "mediumSd": 1.6, "hard": 50.6, "hardSd": 2.0, "rouge": 0.328, "rougeSd": 0.011, "evs": 5.956, "evsSd": 0.229, "aes": 0.816, "aesSd": 0.029}, "setting": "Original", "harness": "SheetAgent", "trials": 3},
  {"model": "GPT-5.4", "score": 64.4, "metrics": {"accuracySd": 1.6, "easy": 74.9, "easySd": 3.8, "medium": 69.1, "mediumSd": 1.8, "hard": 55.6, "hardSd": 0.4, "rouge": 0.327, "rougeSd": 0.015, "evs": 6.154, "evsSd": 0.079, "aes": 0.801, "aesSd": 0.01}, "setting": "Original", "harness": "PandasAI", "trials": 3},
  {"model": "GPT-5.4", "score": 71.1, "metrics": {"accuracySd": 1.2, "easy": 87.4, "easySd": 2.5, "medium": 74.8, "mediumSd": 2.3, "hard": 60.2, "hardSd": 1.6, "rouge": 0.359, "rougeSd": 0.009, "evs": 6.41, "evsSd": 0.104, "aes": 0.84, "aesSd": 0.026}, "setting": "Original", "harness": "PlotPilot", "trials": 3},
  {"model": "Qwen3.7-plus", "score": 66.9, "metrics": {"accuracySd": 2.3, "easy": 83.1, "easySd": 2.5, "medium": 70.3, "mediumSd": 2.3, "hard": 56.3, "hardSd": 2.4, "rouge": 0.378, "rougeSd": 0.013, "evs": 6.426, "evsSd": 0.229, "aes": 0.794, "aesSd": 0.028}, "setting": "Original", "harness": "TaskWeaver", "trials": 3},
  {"model": "Qwen3.7-plus", "score": 62.9, "metrics": {"accuracySd": 3.2, "easy": 77.6, "easySd": 5.0, "medium": 62.7, "mediumSd": 5.1, "hard": 56.1, "hardSd": 0.9, "rouge": 0.327, "rougeSd": 0.022, "evs": 6.571, "evsSd": 0.181, "aes": 0.802, "aesSd": 0.042}, "setting": "Original", "harness": "SheetAgent", "trials": 3},
  {"model": "Qwen3.7-plus", "score": 63.2, "metrics": {"accuracySd": 1.7, "easy": 79.2, "easySd": 1.9, "medium": 63.0, "mediumSd": 1.9, "hard": 55.8, "hardSd": 1.6, "rouge": 0.302, "rougeSd": 0.012, "evs": 4.78, "evsSd": 0.193, "aes": 0.678, "aesSd": 0.028}, "setting": "Original", "harness": "PandasAI", "trials": 3},
  {"model": "Qwen3.7-plus", "score": 68.9, "metrics": {"accuracySd": 1.5, "easy": 83.6, "easySd": 3.3, "medium": 73.9, "mediumSd": 1.0, "hard": 57.6, "hardSd": 1.2, "rouge": 0.344, "rougeSd": 0.016, "evs": 6.91, "evsSd": 0.347, "aes": 0.838, "aesSd": 0.04}, "setting": "Original", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 46.0, "metrics": {"accuracySd": 2.2, "easy": 68.9, "easySd": 2.8, "medium": 44.5, "mediumSd": 3.3, "hard": 36.4, "hardSd": 1.3, "rouge": 0.299, "rougeSd": 0.013, "evs": 4.702, "evsSd": 0.268, "aes": 0.653, "aesSd": 0.044}, "setting": "Original", "harness": "TaskWeaver", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 43.6, "metrics": {"accuracySd": 1.1, "easy": 69.4, "easySd": 2.5, "medium": 47.0, "mediumSd": 1.9, "hard": 28.4, "hardSd": 1.2, "rouge": 0.252, "rougeSd": 0.003, "evs": 4.73, "evsSd": 0.326, "aes": 0.597, "aesSd": 0.022}, "setting": "Original", "harness": "SheetAgent", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 41.4, "metrics": {"accuracySd": 1.9, "easy": 61.7, "easySd": 3.4, "medium": 44.8, "mediumSd": 2.1, "hard": 28.9, "hardSd": 1.2, "rouge": 0.217, "rougeSd": 0.026, "evs": 3.981, "evsSd": 0.247, "aes": 0.61, "aesSd": 0.034}, "setting": "Original", "harness": "PandasAI", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 65.4, "metrics": {"accuracySd": 1.7, "easy": 76.5, "easySd": 2.5, "medium": 67.3, "mediumSd": 2.7, "hard": 58.7, "hardSd": 0.9, "rouge": 0.241, "rougeSd": 0.015, "evs": 5.654, "evsSd": 0.233, "aes": 0.652, "aesSd": 0.031}, "setting": "Original", "harness": "PlotPilot", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "DeepSeek V3.2", "score": 59.0, "metrics": {"accuracySd": 2.3, "easy": 80.3, "easySd": 4.3, "medium": 57.6, "mediumSd": 1.9, "hard": 50.1, "hardSd": 2.0, "evs": 5.25, "evsSd": 0.266, "aes": 0.653, "aesSd": 0.028}, "setting": "Visual access", "harness": "TaskWeaver", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "DeepSeek V3.2", "score": 48.2, "metrics": {"accuracySd": 2.3, "easy": 68.9, "easySd": 4.3, "medium": 54.5, "mediumSd": 1.8, "hard": 33.1, "hardSd": 1.8, "evs": 5.576, "evsSd": 0.232, "aes": 0.709, "aesSd": 0.024}, "setting": "Visual access", "harness": "SheetAgent", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "DeepSeek V3.2", "score": 47.4, "metrics": {"accuracySd": 2.1, "easy": 55.7, "easySd": 4.3, "medium": 50.0, "mediumSd": 1.6, "hard": 41.3, "hardSd": 2.7, "evs": 4.224, "evsSd": 0.232, "aes": 0.557, "aesSd": 0.02}, "setting": "Visual access", "harness": "PandasAI", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "GPT-5.4", "score": 56.3, "metrics": {"accuracySd": 0.7, "evs": 5.926, "evsSd": 0.067, "aes": 0.742, "aesSd": 0.011}, "setting": "No Visualization", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 53.9, "metrics": {"accuracySd": 0.8, "evs": 5.446, "evsSd": 0.092, "aes": 0.655, "aesSd": 0.008}, "setting": "No Visualization", "harness": "PlotPilot", "trials": 3},
  {"model": "GPT-5.4", "score": 61.9, "metrics": {"accuracySd": 0.5, "evs": 6.117, "evsSd": 0.075, "aes": 0.787, "aesSd": 0.01}, "setting": "Repair Only", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 56.6, "metrics": {"accuracySd": 0.5, "evs": 5.179, "evsSd": 0.036, "aes": 0.644, "aesSd": 0.017}, "setting": "Repair Only", "harness": "PlotPilot", "trials": 3},
  {"model": "GPT-5.4", "score": 59.2, "metrics": {"accuracySd": 0.8, "evs": 6.002, "evsSd": 0.079, "aes": 0.773, "aesSd": 0.015}, "setting": "Forced Visualization", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 55.0, "metrics": {"accuracySd": 0.6, "evs": 5.194, "evsSd": 0.042, "aes": 0.639, "aesSd": 0.003}, "setting": "Forced Visualization", "harness": "PlotPilot", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "GPT-5.4", "score": 64.3, "metrics": {"accuracySd": 1.2, "evs": 6.141, "evsSd": 0.152, "aes": 0.793, "aesSd": 0.008}, "setting": "Forced Visualization + Repair", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 58.4, "metrics": {"accuracySd": 0.2, "evs": 5.34, "evsSd": 0.058, "aes": 0.634, "aesSd": 0.024}, "setting": "Forced Visualization + Repair", "harness": "PlotPilot", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
  {"model": "GPT-5.4", "score": 54.4, "metrics": {"accuracySd": 0.8, "evs": 5.819, "evsSd": 0.057, "aes": 0.714, "aesSd": 0.009}, "setting": "Adaptive w/o Repair", "harness": "PlotPilot", "trials": 3},
  {"model": "DeepSeek V3.2", "score": 51.2, "metrics": {"accuracySd": 0.8, "evs": 5.176, "evsSd": 0.059, "aes": 0.636, "aesSd": 0.007}, "setting": "Adaptive w/o Repair", "harness": "PlotPilot", "trials": 3, "models": ["DeepSeek V3.2", "GPT-4o-mini"]},
];

const board: Leaderboard = {
  "benchmark": "structreveal-bench",
  "url": "https://arxiv.org/pdf/2612.22335",
  "feed": "https://arxiv.org/pdf/2612.22335",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Tables 3–5 report mean answer accuracy over three runs. The reader converts accuracy to percentages. Explanation scores retain the paper’s scale. DeepSeek V3.2 uses GPT-4o-mini for vision.",
  "harnesses": "system",
  "parts": {
    "easy": {
      "name": "Easy",
      "group": "Difficulty"
    },
    "medium": {
      "name": "Medium",
      "group": "Difficulty"
    },
    "hard": {
      "name": "Hard",
      "group": "Difficulty"
    }
  },
  "stats": {
    "rouge": {
      "name": "ROUGE-1",
      "unit": "score",
      "better": "higher"
    },
    "evs": {
      "name": "Explanation validity",
      "unit": "score",
      "better": "higher"
    },
    "aes": {
      "name": "Explanation precision (AES-Prec)",
      "unit": "score",
      "better": "higher"
    },
    "accuracySd": {
      "name": "Answer accuracy standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs. Values use percentage points."
    },
    "easySd": {
      "name": "Easy accuracy standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs. Values use percentage points."
    },
    "mediumSd": {
      "name": "Medium accuracy standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs. Values use percentage points."
    },
    "hardSd": {
      "name": "Hard accuracy standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs. Values use percentage points."
    },
    "rougeSd": {
      "name": "ROUGE-1 standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs."
    },
    "evsSd": {
      "name": "Explanation validity standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs."
    },
    "aesSd": {
      "name": "Explanation precision standard deviation",
      "unit": "score",
      "note": "Sample standard deviation across three runs."
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
