import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2 reports the case average of the rubric score on a 0–100 scale. The score weights answers and artifacts equally. The execution figures are case averages.
const digest = 'fe4aa2955280dcb0bbe908bd164a9e115242c065c696c6521b643b64e0d243c5';
const rows: LeaderboardRow[] = [
  {"model": "DeepSeek-V4.1-Flash", "score": 30.21, "metrics": {"tokensAll": 1686600, "minutes": 11.79, "rounds": 19.69, "artifact": 25.66, "answer": 30.29}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "GLM-5.3-Flash", "score": 25.48, "metrics": {"tokensAll": 516600, "minutes": 16.81, "rounds": 11.09, "artifact": 23.02, "answer": 25.55}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "DeepSeek-V4-Pro", "score": 40.55, "metrics": {"tokensAll": 1356500, "minutes": 13.79, "rounds": 34.13, "artifact": 31.92, "answer": 42.98}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "GPT-6-Luna", "score": 32.16, "metrics": {"tokensAll": 222100, "minutes": 14.3, "rounds": 10.11, "artifact": 25.56, "answer": 35.58}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.6-35B-A3B", "score": 9.58, "metrics": {"tokensAll": 266300, "minutes": 11.7, "rounds": 8.2, "artifact": 9.85, "answer": 9.41}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.8-27B", "score": 12.49, "metrics": {"tokensAll": 538000, "minutes": 17.62, "rounds": 8.55, "artifact": 9.89, "answer": 12.0}, "harness": "Codex", "setting": "Temperature 0, up to two submissions"},
  {"model": "DeepSeek-V4.1-Flash", "score": 34.51, "metrics": {"tokensAll": 1430600, "minutes": 12.44, "rounds": 55.28, "artifact": 24.9, "answer": 37.32}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "GLM-5.3-Flash", "score": 15.35, "metrics": {"tokensAll": 551500, "minutes": 17.7, "rounds": 26.26, "artifact": 13.25, "answer": 15.37}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "DeepSeek-V4-Pro", "score": 34.44, "metrics": {"tokensAll": 1399000, "minutes": 15.15, "rounds": 54.59, "artifact": 26.86, "answer": 34.55}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "GPT-6-Luna", "score": 15.13, "metrics": {"tokensAll": 224500, "minutes": 17.0, "rounds": 27.1, "artifact": 15.52, "answer": 14.66}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.6-35B-A3B", "score": 10.14, "metrics": {"tokensAll": 684900, "minutes": 16.85, "rounds": 31.91, "artifact": 7.11, "answer": 9.84}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.8-27B", "score": 10.89, "metrics": {"tokensAll": 680500, "minutes": 16.74, "rounds": 32.62, "artifact": 6.48, "answer": 11.0}, "harness": "Claude Code", "setting": "Temperature 0, up to two submissions"},
  {"model": "DeepSeek-V4.1-Flash", "score": 39.26, "metrics": {"tokensAll": 3103400, "minutes": 12.45, "rounds": 70.14, "artifact": 32.84, "answer": 42.09}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
  {"model": "GLM-5.3-Flash", "score": 18.94, "metrics": {"tokensAll": 1372900, "minutes": 16.73, "rounds": 35.04, "artifact": 17.36, "answer": 20.18}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
  {"model": "DeepSeek-V4-Pro", "score": 39.61, "metrics": {"tokensAll": 2455300, "minutes": 13.08, "rounds": 60.59, "artifact": 31.52, "answer": 41.26}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
  {"model": "GPT-6-Luna", "score": 43.92, "metrics": {"tokensAll": 378200, "minutes": 8.73, "rounds": 27.31, "artifact": 31.68, "answer": 47.92}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.6-35B-A3B", "score": 15.01, "metrics": {"tokensAll": 998300, "minutes": 15.48, "rounds": 48.32, "artifact": 13.41, "answer": 13.8}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
  {"model": "Qwen3.8-27B", "score": 13.01, "metrics": {"tokensAll": 944400, "minutes": 17.36, "rounds": 36.9, "artifact": 11.33, "answer": 11.38}, "harness": "DeepSeek Harness", "setting": "Temperature 0, up to two submissions"},
];

const board: Leaderboard = {
  "benchmark": "eartharena",
  "url": "https://arxiv.org/pdf/2612.22462",
  "feed": "https://arxiv.org/pdf/2612.22462",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 2 reports the case average of the rubric score on a 0–100 scale. The score weights answers and artifacts equally. The execution figures are case averages.",
  "harnesses": "system",
  "stats": {
    "tokensAll": {
      "name": "Mean tokens per case",
      "unit": "tokens",
      "better": "lower"
    },
    "minutes": {
      "name": "Mean time per case",
      "unit": "minutes",
      "better": "lower"
    },
    "rounds": {
      "name": "Mean tool rounds",
      "unit": "count"
    },
    "artifact": {
      "name": "Artifact correctness",
      "unit": "score",
      "better": "higher"
    },
    "answer": {
      "name": "Answer score",
      "unit": "score",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
