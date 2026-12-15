import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Gemini 2.5 report, Tables 2 and 3 on pp. 11 and 13, section 3.1 on p. 12 and Appendix 8.1 on p. 63.
// The report identifies six Gemini API models. The board aliases keep the catalog snapshots aligned with the report.

const rows: LeaderboardRow[] = [
  {"model": "Gemini 1.5 Flash", "score": 36.8, "setting": "pass@1, default sampling"},
  {"model": "Gemini 1.5 Pro", "score": 44.3, "setting": "pass@1, default sampling"},
  {"model": "Gemini 2.0 Flash-Lite", "score": 47.4, "setting": "pass@1, default sampling"},
  {"model": "Gemini 2.0 Flash", "score": 53.7, "setting": "pass@1, default sampling"},
  {"model": "Gemini 2.5 Flash", "score": 75.5, "setting": "pass@1, default sampling"},
  {"model": "Gemini 2.5 Pro", "score": 80.5, "setting": "pass@1, default sampling"},
];

const board: Leaderboard = {
  benchmark: "hiddenmath-hard",
  url: "https://arxiv.org/abs/2507.06261v1",
  feed: "https://arxiv.org/pdf/2507.06261v1",
  terms: "Google DeepMind publishes the fixed comparison in the Gemini 2.5 technical report. The reader checks arXiv version 1.",
  static: "paper",
  headline: "Google reports pass@1 on HiddenMath-Hard with the default AI Studio sampling settings.",
  aliases: {"Gemini 1.5 Flash": "gemini-1-5-flash-sep-2024", "Gemini 1.5 Pro": "gemini-1-5-pro-sept-2024", "Gemini 2.0 Flash-Lite": "gemini-2-0-flash-lite", "Gemini 2.0 Flash": "gemini-2-0-flash-feb-2025", "Gemini 2.5 Flash": "gemini-2-5-flash-jun-2025", "Gemini 2.5 Pro": "gemini-2-5-pro-jun-2025"},
  async fetch() {
    return paperChartRows(board.feed, "c62723123b280f7b79460746efcff9f1fe5bcb743df6271b74c2d2f3059eeac9", rows);
  },
};
export default board;
