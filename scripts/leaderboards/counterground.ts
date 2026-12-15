import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Equation 4 averages the positive and counterfactual accuracies across five tasks. The reader uses the unique counts consistent with Tables 3 and 10. Table 4 reports both tuned checkpoints directly.
const digest = '9700efcb9a9a075bd94d8629610c7c84d22a5d882cd2ad43340d8f3084f59219';
const rows: LeaderboardRow[] = [
  {"model": "Grounding DINO-Tiny", "score": 28.87, "metrics": {"posAttribute": 44.0, "negAttribute": 40.0, "familyAttribute": 28.0, "posQuantity": 16.44, "negQuantity": 8.22, "familyQuantity": 0.0, "posDisambiguation": 43.0, "negDisambiguation": 16.0, "familyDisambiguation": 0.0, "posSpatial": 40.0, "negSpatial": 40.0, "familySpatial": 20.0, "posLanguage": 40.0, "negLanguage": 1.0, "familyLanguage": 1.82, "positive": 36.69, "negative": 21.04, "family": 9.96}, "setting": "Baseline"},
  {"model": "MM-Grounding-DINO-Base", "score": 36.68, "metrics": {"posAttribute": 62.0, "negAttribute": 50.0, "familyAttribute": 42.0, "posQuantity": 20.55, "negQuantity": 2.74, "familyQuantity": 2.74, "posDisambiguation": 67.0, "negDisambiguation": 35.67, "familyDisambiguation": 0.0, "posSpatial": 60.0, "negSpatial": 53.33, "familySpatial": 34.67, "posLanguage": 14.55, "negLanguage": 1.0, "familyLanguage": 1.82, "positive": 44.82, "negative": 28.55, "family": 16.24}, "setting": "Baseline"},
  {"model": "Kosmos-2", "score": 2.45, "metrics": {"posAttribute": 0.0, "negAttribute": 0.0, "familyAttribute": 0.0, "posQuantity": 1.37, "negQuantity": 0.0, "familyQuantity": 0.0, "posDisambiguation": 15.0, "negDisambiguation": 6.33, "familyDisambiguation": 0.0, "posSpatial": 0.0, "negSpatial": 0.0, "familySpatial": 0.0, "posLanguage": 1.82, "negLanguage": 0.0, "familyLanguage": 0.0, "positive": 3.64, "negative": 1.27, "family": 0.0}, "setting": "Baseline"},
  {"model": "Gemma-4-12B-IT", "score": 41.52, "metrics": {"posAttribute": 56.0, "negAttribute": 54.0, "familyAttribute": 44.0, "posQuantity": 13.7, "negQuantity": 17.81, "familyQuantity": 6.85, "posDisambiguation": 51.0, "negDisambiguation": 26.67, "familyDisambiguation": 0.0, "posSpatial": 77.33, "negSpatial": 68.0, "familySpatial": 58.67, "posLanguage": 32.73, "negLanguage": 18.0, "familyLanguage": 16.36, "positive": 46.15, "negative": 36.89, "family": 25.18}, "setting": "Baseline"},
  {"model": "GLM-4.1V-9B-Thinking", "score": 53.34, "metrics": {"posAttribute": 68.0, "negAttribute": 66.0, "familyAttribute": 58.0, "posQuantity": 35.62, "negQuantity": 17.81, "familyQuantity": 1.37, "posDisambiguation": 76.0, "negDisambiguation": 47.33, "familyDisambiguation": 4.0, "posSpatial": 86.67, "negSpatial": 66.67, "familySpatial": 58.67, "posLanguage": 47.27, "negLanguage": 22.0, "familyLanguage": 21.82, "positive": 62.71, "negative": 43.96, "family": 28.77}, "setting": "Baseline"},
  {"model": "InternVL3.5-14B", "score": 60.41, "metrics": {"posAttribute": 80.0, "negAttribute": 66.0, "familyAttribute": 60.0, "posQuantity": 54.79, "negQuantity": 39.04, "familyQuantity": 15.07, "posDisambiguation": 79.0, "negDisambiguation": 44.0, "familyDisambiguation": 0.0, "posSpatial": 90.67, "negSpatial": 62.67, "familySpatial": 61.33, "posLanguage": 50.91, "negLanguage": 37.0, "familyLanguage": 38.18, "positive": 71.07, "negative": 49.74, "family": 34.92}, "setting": "Baseline"},
  {"model": "Qwen3-VL-2B", "score": 57.55, "metrics": {"posAttribute": 80.0, "negAttribute": 64.0, "familyAttribute": 60.0, "posQuantity": 63.01, "negQuantity": 21.23, "familyQuantity": 1.37, "posDisambiguation": 66.0, "negDisambiguation": 36.33, "familyDisambiguation": 0.0, "posSpatial": 88.0, "negSpatial": 62.67, "familySpatial": 57.33, "posLanguage": 47.27, "negLanguage": 47.0, "familyLanguage": 32.73, "positive": 68.86, "negative": 46.25, "family": 30.29}, "setting": "Baseline"},
  {"model": "Qwen3-VL-4B", "score": 61.31, "metrics": {"posAttribute": 82.0, "negAttribute": 72.0, "familyAttribute": 70.0, "posQuantity": 56.16, "negQuantity": 23.97, "familyQuantity": 13.7, "posDisambiguation": 74.0, "negDisambiguation": 41.67, "familyDisambiguation": 0.0, "posSpatial": 92.0, "negSpatial": 64.0, "familySpatial": 61.33, "posLanguage": 67.27, "negLanguage": 40.0, "familyLanguage": 27.27, "positive": 74.29, "negative": 48.33, "family": 34.46}, "setting": "Baseline"},
  {"model": "Qwen3-VL-8B", "score": 59.08, "metrics": {"posAttribute": 76.0, "negAttribute": 66.0, "familyAttribute": 56.0, "posQuantity": 64.38, "negQuantity": 26.03, "familyQuantity": 6.85, "posDisambiguation": 77.0, "negDisambiguation": 49.0, "familyDisambiguation": 4.0, "posSpatial": 88.0, "negSpatial": 77.33, "familySpatial": 72.0, "posLanguage": 49.09, "negLanguage": 18.0, "familyLanguage": 12.73, "positive": 70.89, "negative": 47.27, "family": 30.32}, "setting": "Baseline"},
  {"model": "Qwen3-VL-32B", "score": 66.61, "metrics": {"posAttribute": 76.0, "negAttribute": 72.0, "familyAttribute": 60.0, "posQuantity": 65.75, "negQuantity": 39.73, "familyQuantity": 8.22, "posDisambiguation": 78.0, "negDisambiguation": 50.67, "familyDisambiguation": 2.0, "posSpatial": 92.0, "negSpatial": 72.0, "familySpatial": 69.33, "posLanguage": 70.91, "negLanguage": 49.0, "familyLanguage": 45.45, "positive": 76.53, "negative": 56.68, "family": 37.0}, "setting": "Baseline"},
  {"model": "Qwen3-VL-30B-A3B", "score": 60.24, "metrics": {"posAttribute": 70.0, "negAttribute": 64.0, "familyAttribute": 52.0, "posQuantity": 67.12, "negQuantity": 30.82, "familyQuantity": 4.11, "posDisambiguation": 72.0, "negDisambiguation": 45.33, "familyDisambiguation": 2.0, "posSpatial": 86.67, "negSpatial": 77.33, "familySpatial": 68.0, "posLanguage": 49.09, "negLanguage": 40.0, "familyLanguage": 30.91, "positive": 68.98, "negative": 51.5, "family": 31.4}, "setting": "Baseline"},
  {"model": "Doubao-Seed-2.1-Pro", "score": 69.13, "metrics": {"posAttribute": 84.0, "negAttribute": 74.0, "familyAttribute": 70.0, "posQuantity": 64.38, "negQuantity": 55.48, "familyQuantity": 26.03, "posDisambiguation": 76.0, "negDisambiguation": 50.0, "familyDisambiguation": 10.0, "posSpatial": 88.0, "negSpatial": 73.33, "familySpatial": 68.0, "posLanguage": 69.09, "negLanguage": 57.0, "familyLanguage": 47.27, "positive": 76.29, "negative": 61.96, "family": 44.26}, "setting": "Baseline"},
  {"model": "GPT-5.6-sol", "score": 68.65, "metrics": {"posAttribute": 82.0, "negAttribute": 78.0, "familyAttribute": 70.0, "posQuantity": 73.97, "negQuantity": 49.32, "familyQuantity": 27.4, "posDisambiguation": 78.0, "negDisambiguation": 50.0, "familyDisambiguation": 0.0, "posSpatial": 90.67, "negSpatial": 58.67, "familySpatial": 58.67, "posLanguage": 70.91, "negLanguage": 55.0, "familyLanguage": 45.45, "positive": 79.11, "negative": 58.2, "family": 40.3}, "setting": "Baseline"},
  {"model": "CounterGround-Qwen3-VL-8B", "score": 72.92, "metrics": {"posAttribute": 88.0, "negAttribute": 74.0, "familyAttribute": 74.0, "posQuantity": 73.97, "negQuantity": 60.27, "familyQuantity": 53.42, "posDisambiguation": 74.0, "negDisambiguation": 58.67, "familyDisambiguation": 16.0, "posSpatial": 92.0, "negSpatial": 81.33, "familySpatial": 77.33, "posLanguage": 70.91, "negLanguage": 56.0, "familyLanguage": 40.0, "positive": 79.78, "negative": 66.05, "family": 52.15}, "setting": "Short-CoT LoRA"},
  {"model": "Qwen3-VL-8B (CounterGround Long-CoT)", "score": 65.16, "metrics": {"positive": 67.31, "negative": 63}, "setting": "Long-CoT LoRA"},
];

const board: Leaderboard = {
  "benchmark": "counterground",
  "url": "https://arxiv.org/pdf/2612.19959",
  "feed": "https://arxiv.org/pdf/2612.19959",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Equation 4 averages the positive and counterfactual accuracies across five tasks. The reader uses the unique counts consistent with Tables 3 and 10. Table 4 reports both tuned checkpoints directly.",
  "parts": {
    "posAttribute": {
      "name": "Attribute",
      "group": "Positive"
    },
    "negAttribute": {
      "name": "Attribute",
      "group": "Counterfactual"
    },
    "familyAttribute": {
      "name": "Attribute",
      "group": "Strict family"
    },
    "posQuantity": {
      "name": "Quantity",
      "group": "Positive"
    },
    "negQuantity": {
      "name": "Quantity",
      "group": "Counterfactual"
    },
    "familyQuantity": {
      "name": "Quantity",
      "group": "Strict family"
    },
    "posDisambiguation": {
      "name": "Disambiguation",
      "group": "Positive"
    },
    "negDisambiguation": {
      "name": "Disambiguation",
      "group": "Counterfactual"
    },
    "familyDisambiguation": {
      "name": "Disambiguation",
      "group": "Strict family"
    },
    "posSpatial": {
      "name": "Spatial",
      "group": "Positive"
    },
    "negSpatial": {
      "name": "Spatial",
      "group": "Counterfactual"
    },
    "familySpatial": {
      "name": "Spatial",
      "group": "Strict family"
    },
    "posLanguage": {
      "name": "Language",
      "group": "Positive"
    },
    "negLanguage": {
      "name": "Language",
      "group": "Counterfactual"
    },
    "familyLanguage": {
      "name": "Language",
      "group": "Strict family"
    },
    "positive": "Positive macro accuracy",
    "negative": "Counterfactual macro accuracy"
  },
  "stats": {
    "family": {
      "name": "Strict family accuracy",
      "unit": "%",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
