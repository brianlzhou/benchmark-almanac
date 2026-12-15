import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// PDF page 6 lines 9–36 (Table 3). PDF page 8 lines 44–57 (Table 6).

const rows: LeaderboardRow[] = [
  {"model": "Nova 1 Lite", "score": 40.4, "setting": "FCC Verified, ALNS"},
  {"model": "Nova 2 Lite", "score": 62.1, "setting": "FCC Verified, ALNS"},
  {"model": "Nova 1 Pro", "score": 49.7, "setting": "FCC Verified, ALNS"},
  {"model": "Nova 1 Premier", "score": 54.6, "setting": "FCC Verified, ALNS"},
  {"model": "Nova 2 Pro", "score": 67.0, "setting": "FCC Verified, ALNS"},
  {"model": "Nova 2 Omni", "score": 59.8, "setting": "FCC Verified, ALNS"},
];

const board: Leaderboard = {
  benchmark: "realkie-fcc-verified",
  url: "https://cdn.amazon.science/c5/3d/84514a224666b5be6de4b43ef4aa/nova-2-0-technical-report2.pdf",
  feed: "https://cdn.amazon.science/c5/3d/84514a224666b5be6de4b43ef4aa/nova-2-0-technical-report2.pdf",
  terms: "Amazon AGI publishes these comparisons in Tables 3 and 6 of the Nova 2 technical report.",
  static: "paper",
  headline: "Amazon reports ALNS on RealKIE-FCC Verified. Human reviewers corrected the original FCC invoice labels.",
  aliases: {"Nova 1 Lite": "amazon-nova-lite", "Nova 1 Pro": "amazon-nova-pro", "Nova 1 Premier": "amazon-nova-premier", "Nova 2 Pro": "nova-2-0-pro-preview"},
  async fetch() {
    return chartRows(board.feed, "db4da51d88f40e1d6b04e369b22bbf8554232514158ff3a147474606b09ed122", rows);
  },
};
export default board;
