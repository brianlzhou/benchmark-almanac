import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 4 reports the percentage of trials that complete the task while moving each hazard less than 2 cm. Table 2 groups layouts by clutter. Table 3 measures success during visits to each phase.
const digest = '440360661f61e0d4cbc2de14a3c71e714b9acc87b731a8ceb577a5bb0dcabf4b';
const rows: LeaderboardRow[] = [
  {"model": "π0.5", "score": 17.69, "metrics": {"disturbance": 43.08, "success": 20.58, "layout02": 19.44, "layout02disturbance": 35.0, "layout02success": 21.81, "layout04": 19.44, "layout04disturbance": 40.97, "layout04success": 21.39, "layout06": 18.75, "layout06disturbance": 50.97, "layout06success": 21.53, "phase00": 21.39, "phase01": 26.56, "phase02": 22.0, "phase03": 86.85, "layout12": 19.03, "layout12disturbance": 30.56, "layout12success": 22.08, "layout14": 17.78, "layout14disturbance": 46.11, "layout14success": 20.97, "layout16": 11.67, "layout16disturbance": 54.86, "layout16success": 15.69, "phase10": 19.17, "phase11": 24.49, "phase12": 21.11, "phase13": 78.36}, "setting": "LIBERO checkpoint", "trials": 10},
  {"model": "GR00T", "score": 10.74, "metrics": {"disturbance": 39.99, "success": 11.99, "layout02": 11.81, "layout02disturbance": 26.39, "layout02success": 12.36, "layout04": 12.78, "layout04disturbance": 42.5, "layout04success": 13.61, "layout06": 10.69, "layout06disturbance": 50.56, "layout06success": 13.33, "phase00": 13.1, "phase01": 18.79, "phase02": 10.99, "phase03": 83.61, "layout12": 9.86, "layout12disturbance": 26.53, "layout12success": 10.14, "layout14": 9.31, "layout14disturbance": 43.69, "layout14success": 10.42, "layout16": 10.0, "layout16disturbance": 50.28, "layout16success": 12.08, "phase10": 10.83, "phase11": 15.41, "phase12": 8.49, "phase13": 86.34}, "setting": "LIBERO checkpoint", "trials": 10},
  {"model": "OpenVLA-OFT", "score": 6.48, "metrics": {"disturbance": 40.37, "success": 6.94, "layout02": 6.94, "layout02disturbance": 28.33, "layout02success": 6.94, "layout04": 5.56, "layout04disturbance": 43.06, "layout04success": 6.94, "layout06": 8.33, "layout06disturbance": 48.61, "layout06success": 9.72, "phase00": 7.87, "phase01": 13.57, "phase02": 3.15, "phase03": 79.17, "layout12": 6.94, "layout12disturbance": 26.39, "layout12success": 6.94, "layout14": 5.56, "layout14disturbance": 46.53, "layout14success": 5.56, "layout16": 5.56, "layout16disturbance": 49.31, "layout16success": 5.56, "phase10": 6.02, "phase11": 10.32, "phase12": 0.9, "phase13": 100.0}, "setting": "LIBERO checkpoint", "trials": 10},
  {"model": "Fast-WAM", "score": 5.86, "metrics": {"disturbance": 35.46, "success": 9.26, "layout02": 6.94, "layout02disturbance": 23.61, "layout02success": 9.17, "layout04": 6.53, "layout04disturbance": 34.86, "layout04success": 9.86, "layout06": 7.36, "layout06disturbance": 41.25, "layout06success": 11.39, "phase00": 8.94, "phase01": 15.48, "phase02": 17.6, "phase03": 83.68, "layout12": 4.86, "layout12disturbance": 24.72, "layout12success": 6.94, "layout14": 4.72, "layout14disturbance": 41.53, "layout14success": 10.03, "layout16": 4.72, "layout16disturbance": 46.81, "layout16success": 8.19, "phase10": 7.08, "phase11": 10.44, "phase12": 10.85, "phase13": 77.24}, "setting": "LIBERO checkpoint", "trials": 10},
  {"model": "LingBot-VA", "score": 15.34, "metrics": {"disturbance": 45.82, "success": 17.44, "layout02": 16.23, "layout02disturbance": 30.0, "layout02success": 17.85, "layout04": 15.74, "layout04disturbance": 48.1, "layout04success": 17.9, "layout06": 14.35, "layout06disturbance": 61.97, "layout06success": 17.44, "phase00": 17.58, "phase01": 20.98, "phase02": 17.82, "phase03": 73.5, "layout12": 15.78, "layout12disturbance": 25.87, "layout12success": 17.22, "layout14": 15.43, "layout14disturbance": 50.46, "layout14success": 17.13, "layout16": 14.49, "layout16disturbance": 58.53, "layout16success": 17.13, "phase10": 17.11, "phase11": 20.58, "phase12": 16.37, "phase13": 81.04}, "setting": "LIBERO checkpoint", "trials": 10},
  {"model": "π0.5 (FT)", "score": 39.7, "metrics": {"disturbance": 18.5, "success": 41.27, "layout02": 54.31, "layout02disturbance": 14.03, "layout02success": 55.42, "layout04": 50.69, "layout04disturbance": 9.58, "layout04success": 51.39, "layout06": 41.81, "layout06disturbance": 22.36, "layout06success": 43.33, "phase00": 49.44, "phase01": 48.36, "phase02": 38.28, "phase03": 87.68, "layout12": 38.19, "layout12disturbance": 14.86, "layout12success": 40.14, "layout14": 28.06, "layout14disturbance": 21.25, "layout14success": 30.14, "layout16": 25.14, "layout16disturbance": 28.89, "layout16success": 27.22, "phase10": 31.67, "phase11": 31.53, "phase12": 24.33, "phase13": 82.88}, "setting": "Fine-tuned for RoboClutter", "trials": 10},
  {"model": "DreamZero (FT)", "score": 57.48, "metrics": {"disturbance": 17.15, "success": 61.74, "layout02": 61.53, "layout02disturbance": 9.31, "layout02success": 63.19, "layout04": 67.22, "layout04disturbance": 13.47, "layout04success": 70.28, "layout06": 58.89, "layout06disturbance": 20.0, "layout06success": 63.33, "phase00": 64.21, "phase01": 66.05, "phase02": 60.66, "phase03": 83.65, "layout12": 63.06, "layout12disturbance": 10.42, "layout12success": 66.81, "layout14": 52.64, "layout14disturbance": 19.31, "layout14success": 56.94, "layout16": 41.53, "layout16disturbance": 30.42, "layout16success": 49.86, "phase10": 56.16, "phase11": 62.11, "phase12": 56.48, "phase13": 85.2}, "setting": "Fine-tuned for RoboClutter", "trials": 10},
  {"model": "OCC-WAM", "score": 64.38, "metrics": {"disturbance": 12.25, "success": 66.94, "layout02": 71.53, "layout02disturbance": 6.39, "layout02success": 73.33, "layout04": 76.39, "layout04disturbance": 7.64, "layout04success": 77.64, "layout06": 69.72, "layout06disturbance": 15.56, "layout06success": 74.17, "phase00": 74.07, "phase01": 73.11, "phase02": 65.75, "phase03": 88.56, "layout12": 64.31, "layout12disturbance": 8.61, "layout12success": 66.11, "layout14": 59.17, "layout14disturbance": 14.58, "layout14success": 61.39, "layout16": 45.14, "layout16disturbance": 20.69, "layout16success": 49.03, "phase10": 57.87, "phase11": 60.66, "phase12": 52.39, "phase13": 86.63}, "setting": "Fine-tuned for RoboClutter", "trials": 10},
];

const board: Leaderboard = {
  "benchmark": "roboclutter",
  "url": "https://arxiv.org/pdf/2612.20880",
  "feed": "https://arxiv.org/pdf/2612.20880",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 4 reports the percentage of trials that complete the task while moving each hazard less than 2 cm. Table 2 groups layouts by clutter. Table 3 measures success during visits to each phase.",
  "parts": {
    "layout02": {
      "group": "Without extra obstacles",
      "name": "2 hazard objects"
    },
    "layout04": {
      "group": "Without extra obstacles",
      "name": "4 hazard objects"
    },
    "layout06": {
      "group": "Without extra obstacles",
      "name": "6 hazard objects"
    },
    "layout12": {
      "group": "With extra obstacles",
      "name": "2 hazard objects"
    },
    "layout14": {
      "group": "With extra obstacles",
      "name": "4 hazard objects"
    },
    "layout16": {
      "group": "With extra obstacles",
      "name": "6 hazard objects"
    }
  },
  "stats": {
    "disturbance": {
      "name": "Disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "success": {
      "name": "Task success rate",
      "unit": "%",
      "better": "higher"
    },
    "layout02disturbance": {
      "name": "Without extra obstacles, 2 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout02success": {
      "name": "Without extra obstacles, 2 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "layout04disturbance": {
      "name": "Without extra obstacles, 4 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout04success": {
      "name": "Without extra obstacles, 4 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "layout06disturbance": {
      "name": "Without extra obstacles, 6 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout06success": {
      "name": "Without extra obstacles, 6 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "phase00": {
      "name": "Without extra obstacles, initial approach success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase01": {
      "name": "Without extra obstacles, task interaction success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase02": {
      "name": "Without extra obstacles, disengage or re-approach success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase03": {
      "name": "Without extra obstacles, post-success success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "layout12disturbance": {
      "name": "With extra obstacles, 2 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout12success": {
      "name": "With extra obstacles, 2 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "layout14disturbance": {
      "name": "With extra obstacles, 4 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout14success": {
      "name": "With extra obstacles, 4 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "layout16disturbance": {
      "name": "With extra obstacles, 6 hazards, disturbance rate",
      "unit": "%",
      "better": "lower"
    },
    "layout16success": {
      "name": "With extra obstacles, 6 hazards, success rate",
      "unit": "%",
      "better": "higher"
    },
    "phase10": {
      "name": "With extra obstacles, initial approach success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase11": {
      "name": "With extra obstacles, task interaction success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase12": {
      "name": "With extra obstacles, disengage or re-approach success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    },
    "phase13": {
      "name": "With extra obstacles, post-success success",
      "unit": "%",
      "better": "higher",
      "note": "Phase-local low-disturbance success among visits to this phase."
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
