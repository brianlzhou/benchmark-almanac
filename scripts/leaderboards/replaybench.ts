import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 1 gives mean joint recognition F1 across EchoFake Closed, EchoFake Open and ReplayDF. The authors report ReplayFake-CN separately. Tables 2 and 3 add single-attribute F1 and agreement.
const digest = 'ad8256c2ae174354fe5c3387073fdeba30c265b5121990c17dab1fa1ef02e96c';
const rows: LeaderboardRow[] = [
  {"model": "XLSR-Linear", "score": 57.72, "metrics": {"closedRD": 99.63, "closedRR": 98.16, "closedDD": 99.43, "closedDR": 98.02, "closed": 98.81, "openSetRD": 78.83, "openSetRR": 40.13, "openSetDD": 75.64, "openSetDR": 49.34, "openSet": 60.99, "replayDFRR": 7.72, "replayDFDR": 19.02, "replayDF": 13.37, "cn": 12.09}, "setting": "Supervised detector"},
  {"model": "XLSR-AASIST", "score": 55.23, "metrics": {"closedRD": 98.68, "closedRR": 97.97, "closedDD": 98.66, "closedDR": 98.02, "closed": 98.33, "openSetRD": 86.69, "openSetRR": 19.96, "openSetDD": 71.91, "openSetDR": 49.4, "openSet": 56.99, "replayDFRR": 7.02, "replayDFDR": 13.69, "replayDF": 10.36, "cn": 8.27}, "setting": "Supervised detector"},
  {"model": "WavLM-Nes2Net", "score": 44.39, "metrics": {"closedRD": 78.15, "closedRR": 66.01, "closedDD": 84.08, "closedDR": 78.77, "closed": 76.75, "openSetRD": 67.84, "openSetRR": 20.45, "openSetDD": 56.81, "openSetDR": 39.42, "openSet": 46.13, "replayDFRR": 0.82, "replayDFDR": 19.75, "replayDF": 10.29, "cn": 18.26}, "setting": "Supervised detector"},
  {"model": "MMS-Linear", "score": 55.76, "metrics": {"closedRD": 99.73, "closedRR": 94.81, "closedDD": 99.7, "closedDR": 95.24, "closed": 97.37, "openSetRD": 88.09, "openSetRR": 8.79, "openSetDD": 82.99, "openSetDR": 59.34, "openSet": 59.8, "replayDFRR": 1.97, "replayDFDR": 18.26, "replayDF": 10.12, "cn": 12.85}, "setting": "Supervised detector"},
  {"model": "MMS-AASIST", "score": 59.0, "metrics": {"closedRD": 99.3, "closedRR": 97.59, "closedDD": 99.17, "closedDR": 97.53, "closed": 98.4, "openSetRD": 90.14, "openSetRR": 25.93, "openSetDD": 77.99, "openSetDR": 55.02, "openSet": 62.27, "replayDFRR": 6.73, "replayDFDR": 25.94, "replayDF": 16.34, "cn": 25.1}, "setting": "Supervised detector"},
  {"model": "ReplayFactor", "score": 71.23, "metrics": {"closedRD": 99.04, "closedRR": 97.16, "closedDD": 98.72, "closedDR": 96.81, "closed": 97.93, "openSetRD": 93.91, "openSetRR": 61.12, "openSetDD": 82.01, "openSetDR": 68.72, "openSet": 76.44, "replayDFRR": 38.31, "replayDFDR": 40.32, "replayDF": 39.32, "cn": 33.68}, "setting": "Supervised detector"},
  {"model": "Qwen2.5-Omni-3B", "score": 7.17, "metrics": {"closedRD": 40.17, "closedRR": 1.7, "closedDD": 1.18, "closedDR": 0.0, "closed": 10.76, "openSetRD": 40.07, "openSetRR": 0.71, "openSetDD": 0.83, "openSetDR": 0.0, "openSet": 10.4, "replayDFRR": 0.68, "replayDFDR": 0.0, "replayDF": 0.34, "cn": 0.0, "closedS": 33.5, "closedP": 36.3, "closedA": 48.83, "closedAgreeS": 99.62, "closedAgreeP": 97.58, "closedAgreeA": 4.76, "openSetS": 33.53, "openSetP": 35.1, "openSetA": 50.51, "openSetAgreeS": 99.72, "openSetAgreeP": 98.25, "openSetAgreeA": 5.19, "replayDFS": 33.79, "replayDFP": 6.95, "replayDFA": 99.68, "replayDFAgreeS": 99.02, "replayDFAgreeP": 97.68, "replayDFAgreeA": 3.92, "cnS": 0.18, "cnP": 4.1, "cnA": 100.0, "cnAgreeS": 99.76, "cnAgreeP": 98.17, "cnAgreeA": 0.69}, "setting": "Zero-shot"},
  {"model": "Qwen2.5-Omni-3B (ReplayBench SFT)", "score": 65.51, "metrics": {"closedRD": 97.68, "closedRR": 92.42, "closedDD": 96.74, "closedDR": 92.41, "closed": 94.81, "openSetRD": 91.35, "openSetRR": 61.79, "openSetDD": 72.86, "openSetDR": 59.3, "openSet": 71.33, "replayDFRR": 14.57, "replayDFDR": 46.2, "replayDF": 30.39, "cn": 12.84, "closedS": 95.63, "closedP": 99.42, "closedA": 98.42, "closedAgreeS": 96.44, "closedAgreeP": 98.73, "closedAgreeA": 99.28, "openSetS": 91.38, "openSetP": 76.93, "openSetA": 95.07, "openSetAgreeS": 93.89, "openSetAgreeP": 92.48, "openSetAgreeA": 97.7, "replayDFS": 42.83, "replayDFP": 51.17, "replayDFA": 99.58, "replayDFAgreeS": 93.31, "replayDFAgreeP": 75.36, "replayDFAgreeA": 99.61, "cnS": 94.14, "cnP": 14.49, "cnA": 100.0, "cnAgreeS": 89.81, "cnAgreeP": 88.08, "cnAgreeA": 99.68}, "setting": "Supervised fine-tuning"},
  {"model": "Step-Audio-2-mini", "score": 6.76, "metrics": {"closedRD": 39.96, "closedRR": 0.0, "closedDD": 0.66, "closedDR": 0.0, "closed": 10.15, "openSetRD": 39.81, "openSetRR": 0.06, "openSetDD": 0.65, "openSetDR": 0.0, "openSet": 10.13, "replayDFRR": 0.0, "replayDFDR": 0.01, "replayDF": 0.0, "cn": 0.0, "closedS": 33.97, "closedP": 33.3, "closedA": 20.53, "closedAgreeS": 99.28, "closedAgreeP": 99.28, "closedAgreeA": 99.55, "openSetS": 33.7, "openSetP": 33.39, "openSetA": 20.34, "openSetAgreeS": 99.41, "openSetAgreeP": 99.3, "openSetAgreeA": 99.53, "replayDFS": 33.99, "replayDFP": 0.5, "replayDFA": 0.78, "replayDFAgreeS": 99.71, "replayDFAgreeP": 99.76, "replayDFAgreeA": 99.68, "cnS": 0.19, "cnP": 0.21, "cnA": 0.16, "cnAgreeS": 99.93, "cnAgreeP": 99.9, "cnAgreeA": 99.93}, "setting": "Zero-shot"},
  {"model": "Step-Audio-2-mini (ReplayBench SFT)", "score": 67.86, "metrics": {"closedRD": 97.83, "closedRR": 93.37, "closedDD": 96.87, "closedDR": 92.81, "closed": 95.22, "openSetRD": 96.72, "openSetRR": 79.51, "openSetDD": 79.51, "openSetDR": 68.37, "openSet": 81.03, "replayDFRR": 23.84, "replayDFDR": 30.83, "replayDF": 27.34, "cn": 34.09, "closedS": 96.39, "closedP": 99.03, "closedA": 98.56, "closedAgreeS": 97.56, "closedAgreeP": 98.65, "closedAgreeA": 99.37, "openSetS": 90.47, "openSetP": 85.82, "openSetA": 98.15, "openSetAgreeS": 95.12, "openSetAgreeP": 92.29, "openSetAgreeA": 99.11, "replayDFS": 45.06, "replayDFP": 46.42, "replayDFA": 99.71, "replayDFAgreeS": 88.77, "replayDFAgreeP": 80.63, "replayDFAgreeA": 98.81, "cnS": 99.18, "cnP": 26.75, "cnA": 100.0, "cnAgreeS": 93.98, "cnAgreeP": 75.4, "cnAgreeA": 99.9}, "setting": "Supervised fine-tuning"},
  {"model": "Kimi-Audio-7B", "score": 22.53, "metrics": {"closedRD": 0.66, "closedRR": 37.94, "closedDD": 0.0, "closedDR": 11.36, "closed": 12.49, "openSetRD": 0.25, "openSetRR": 38.4, "openSetDD": 0.0, "openSetDR": 8.41, "openSet": 11.76, "replayDFRR": 66.89, "replayDFDR": 19.79, "replayDF": 43.34, "cn": 39.71, "closedS": 42.63, "closedP": 34.12, "closedA": 43.73, "closedAgreeS": 64.63, "closedAgreeP": 98.78, "closedAgreeA": 99.38, "openSetS": 40.14, "openSetP": 34.4, "openSetA": 43.53, "openSetAgreeS": 63.3, "openSetAgreeP": 98.41, "openSetAgreeA": 99.26, "replayDFS": 34.14, "replayDFP": 99.96, "replayDFA": 99.37, "replayDFAgreeS": 24.51, "replayDFAgreeP": 99.93, "replayDFAgreeA": 98.74, "cnS": 98.42, "cnP": 100.0, "cnA": 99.14, "cnAgreeS": 26.77, "cnAgreeP": 99.94, "cnAgreeA": 98.28}, "setting": "Zero-shot"},
  {"model": "Kimi-Audio-7B (ReplayBench SFT)", "score": 58.18, "metrics": {"closedRD": 98.13, "closedRR": 96.15, "closedDD": 98.07, "closedDR": 96.09, "closed": 97.11, "openSetRD": 70.24, "openSetRR": 51.91, "openSetDD": 78.87, "openSetDR": 53.17, "openSet": 63.55, "replayDFRR": 10.92, "replayDFDR": 16.86, "replayDF": 13.89, "cn": 1.8, "closedS": 96.71, "closedP": 99.88, "closedA": 98.31, "closedAgreeS": 97.18, "closedAgreeP": 99.72, "closedAgreeA": 98.56, "openSetS": 93.42, "openSetP": 71.62, "openSetA": 81.95, "openSetAgreeS": 94.42, "openSetAgreeP": 94.78, "openSetAgreeA": 90.39, "replayDFS": 50.1, "replayDFP": 32.55, "replayDFA": 96.21, "replayDFAgreeS": 79.88, "replayDFAgreeP": 89.05, "replayDFAgreeA": 78.82, "cnS": 98.39, "cnP": 22.47, "cnA": 89.48, "cnAgreeS": 91.42, "cnAgreeP": 87.88, "cnAgreeA": 81.69}, "setting": "Supervised fine-tuning"},
  {"model": "Gemma-4-12B-it", "score": 6.72, "metrics": {"closedRD": 40.01, "closedRR": 0.13, "closedDD": 0.27, "closedDR": 0.0, "closed": 10.1, "openSetRD": 40.0, "openSetRR": 0.0, "openSetDD": 0.19, "openSetDR": 0.0, "openSet": 10.05, "replayDFRR": 0.02, "replayDFDR": 0.0, "replayDF": 0.01, "cn": 0.0, "closedS": 33.91, "closedP": 33.36, "closedA": 20.47, "closedAgreeS": 99.7, "closedAgreeP": 99.85, "closedAgreeA": 99.67, "openSetS": 33.69, "openSetP": 33.34, "openSetA": 20.41, "openSetAgreeS": 99.7, "openSetAgreeP": 99.96, "openSetAgreeA": 99.71, "replayDFS": 33.35, "replayDFP": 0.0, "replayDFA": 0.32, "replayDFAgreeS": 99.93, "replayDFAgreeP": 99.88, "replayDFAgreeA": 99.72, "cnS": 16.73, "cnP": 0.01, "cnA": 14.91, "cnAgreeS": 90.82, "cnAgreeP": 95.87, "cnAgreeA": 94.35}, "setting": "Zero-shot"},
  {"model": "Gemma-4-12B-it (ReplayBench SFT)", "score": 58.87, "metrics": {"closedRD": 94.49, "closedRR": 91.61, "closedDD": 96.21, "closedDR": 93.0, "closed": 93.83, "openSetRD": 75.15, "openSetRR": 22.4, "openSetDD": 78.65, "openSetDR": 62.82, "openSet": 59.76, "replayDFRR": 22.2, "replayDFDR": 23.83, "replayDF": 23.02, "cn": 26.98, "closedS": 95.59, "closedP": 98.81, "closedA": 96.66, "closedAgreeS": 96.13, "closedAgreeP": 97.85, "closedAgreeA": 97.1, "openSetS": 86.2, "openSetP": 67.69, "openSetA": 86.31, "openSetAgreeS": 89.08, "openSetAgreeP": 87.93, "openSetAgreeA": 90.86, "replayDFS": 51.38, "replayDFP": 28.31, "replayDFA": 94.84, "replayDFAgreeS": 75.14, "replayDFAgreeP": 77.35, "replayDFAgreeA": 85.79, "cnS": 47.73, "cnP": 19.86, "cnA": 95.98, "cnAgreeS": 53.49, "cnAgreeP": 83.08, "cnAgreeA": 79.31}, "setting": "Supervised fine-tuning"},
  {"model": "SALMONN-2", "score": 28.03, "metrics": {"closedRD": 55.04, "closedRR": 46.44, "closedDD": 2.99, "closedDR": 0.0, "closed": 26.12, "openSetRD": 48.0, "openSetRR": 44.43, "openSetDD": 8.69, "openSetDR": 0.0, "openSet": 25.28, "replayDFRR": 65.33, "replayDFDR": 0.06, "replayDF": 32.7, "cn": 0.36, "closedS": 34.06, "closedP": 56.0, "closedA": 66.07, "closedAgreeS": 99.52, "closedAgreeP": 70.54, "closedAgreeA": 73.01, "openSetS": 34.21, "openSetP": 50.34, "openSetA": 64.66, "openSetAgreeS": 99.01, "openSetAgreeP": 65.96, "openSetAgreeA": 64.83, "replayDFS": 35.25, "replayDFP": 90.41, "replayDFA": 93.56, "replayDFAgreeS": 99.06, "replayDFAgreeP": 84.84, "replayDFAgreeA": 88.28, "cnS": 14.16, "cnP": 99.3, "cnA": 98.56, "cnAgreeS": 94.95, "cnAgreeP": 86.04, "cnAgreeA": 91.42}, "setting": "Zero-shot"},
  {"model": "SALMONN-2 (ReplayBench SFT)", "score": 61.54, "metrics": {"closedRD": 94.84, "closedRR": 89.91, "closedDD": 95.54, "closedDR": 90.78, "closed": 92.77, "openSetRD": 88.34, "openSetRR": 49.94, "openSetDD": 79.24, "openSetDR": 66.33, "openSet": 70.96, "replayDFRR": 4.59, "replayDFDR": 37.19, "replayDF": 20.89, "cn": 46.5, "closedS": 92.76, "closedP": 97.83, "closedA": 95.48, "closedAgreeS": 94.36, "closedAgreeP": 97.38, "closedAgreeA": 97.28, "openSetS": 85.36, "openSetP": 87.21, "openSetA": 95.64, "openSetAgreeS": 92.38, "openSetAgreeP": 89.43, "openSetAgreeA": 94.51, "replayDFS": 35.46, "replayDFP": 72.97, "replayDFA": 99.97, "replayDFAgreeS": 94.93, "replayDFAgreeP": 71.84, "replayDFAgreeA": 99.69, "cnS": 97.69, "cnP": 63.92, "cnA": 99.62, "cnAgreeS": 95.4, "cnAgreeP": 71.79, "cnAgreeA": 98.66}, "setting": "Supervised fine-tuning"},
];

const board: Leaderboard = {
  "benchmark": "replaybench",
  "url": "https://arxiv.org/pdf/2612.20888",
  "feed": "https://arxiv.org/pdf/2612.20888",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 1 gives mean joint recognition F1 across EchoFake Closed, EchoFake Open and ReplayDF. The authors report ReplayFake-CN separately. Tables 2 and 3 add single-attribute F1 and agreement.",
  "parts": {
    "closed": "EchoFake Closed",
    "openSet": "EchoFake Open",
    "replayDF": "ReplayDF",
    "cn": "ReplayFake-CN"
  },
  "stats": {
    "closedS": {
      "name": "EchoFake Closed source F1",
      "unit": "%",
      "better": "higher"
    },
    "closedAgreeS": {
      "name": "EchoFake Closed source agreement",
      "unit": "%",
      "better": "higher"
    },
    "closedP": {
      "name": "EchoFake Closed presentation F1",
      "unit": "%",
      "better": "higher"
    },
    "closedAgreeP": {
      "name": "EchoFake Closed presentation agreement",
      "unit": "%",
      "better": "higher"
    },
    "closedA": {
      "name": "EchoFake Closed authenticity F1",
      "unit": "%",
      "better": "higher"
    },
    "closedAgreeA": {
      "name": "EchoFake Closed authenticity agreement",
      "unit": "%",
      "better": "higher"
    },
    "closedRD": {
      "name": "EchoFake Closed direct human F1",
      "unit": "%",
      "better": "higher"
    },
    "closedRR": {
      "name": "EchoFake Closed replayed human F1",
      "unit": "%",
      "better": "higher"
    },
    "closedDD": {
      "name": "EchoFake Closed direct synthetic F1",
      "unit": "%",
      "better": "higher"
    },
    "closedDR": {
      "name": "EchoFake Closed replayed synthetic F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetS": {
      "name": "EchoFake Open source F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetAgreeS": {
      "name": "EchoFake Open source agreement",
      "unit": "%",
      "better": "higher"
    },
    "openSetP": {
      "name": "EchoFake Open presentation F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetAgreeP": {
      "name": "EchoFake Open presentation agreement",
      "unit": "%",
      "better": "higher"
    },
    "openSetA": {
      "name": "EchoFake Open authenticity F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetAgreeA": {
      "name": "EchoFake Open authenticity agreement",
      "unit": "%",
      "better": "higher"
    },
    "openSetRD": {
      "name": "EchoFake Open direct human F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetRR": {
      "name": "EchoFake Open replayed human F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetDD": {
      "name": "EchoFake Open direct synthetic F1",
      "unit": "%",
      "better": "higher"
    },
    "openSetDR": {
      "name": "EchoFake Open replayed synthetic F1",
      "unit": "%",
      "better": "higher"
    },
    "replayDFS": {
      "name": "ReplayDF source F1",
      "unit": "%",
      "better": "higher"
    },
    "replayDFAgreeS": {
      "name": "ReplayDF source agreement",
      "unit": "%",
      "better": "higher"
    },
    "replayDFP": {
      "name": "ReplayDF presentation F1",
      "unit": "%",
      "better": "higher"
    },
    "replayDFAgreeP": {
      "name": "ReplayDF presentation agreement",
      "unit": "%",
      "better": "higher"
    },
    "replayDFA": {
      "name": "ReplayDF authenticity F1",
      "unit": "%",
      "better": "higher"
    },
    "replayDFAgreeA": {
      "name": "ReplayDF authenticity agreement",
      "unit": "%",
      "better": "higher"
    },
    "replayDFRR": {
      "name": "ReplayDF replayed human F1",
      "unit": "%",
      "better": "higher"
    },
    "replayDFDR": {
      "name": "ReplayDF replayed synthetic F1",
      "unit": "%",
      "better": "higher"
    },
    "cnS": {
      "name": "ReplayFake-CN source F1",
      "unit": "%",
      "better": "higher"
    },
    "cnAgreeS": {
      "name": "ReplayFake-CN source agreement",
      "unit": "%",
      "better": "higher"
    },
    "cnP": {
      "name": "ReplayFake-CN presentation F1",
      "unit": "%",
      "better": "higher"
    },
    "cnAgreeP": {
      "name": "ReplayFake-CN presentation agreement",
      "unit": "%",
      "better": "higher"
    },
    "cnA": {
      "name": "ReplayFake-CN authenticity F1",
      "unit": "%",
      "better": "higher"
    },
    "cnAgreeA": {
      "name": "ReplayFake-CN authenticity agreement",
      "unit": "%",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
