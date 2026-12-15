import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';

// HTML table 0 Rows 1, 2 and header row 0. Eval Methodology and Results, Text-to-Image.

const rows: LeaderboardRow[] = [
  {"metrics": {"design": 1048, "overallMargin": 14}, "model": "Nano Banana 2.1 (Thinking)", "score": 1050, "setting": "Nano Banana 2.1 card · Thinking"},
  {"metrics": {"design": 1001, "designMargin": 17, "overallMargin": 13}, "model": "Nano Banana 2.1 (No Thinking)", "score": 1015, "setting": "Nano Banana 2.1 card · No Thinking"},
  {"metrics": {"design": 961, "designMargin": 12, "overallMargin": 7}, "model": "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)", "score": 990, "setting": "Nano Banana 2.1 card · Thinking"},
  {"metrics": {"design": 912, "designMargin": 12, "overallMargin": 8}, "model": "Gemini 3 Pro Image (“Nano Banana Pro”)", "score": 935, "setting": "Nano Banana 2.1 card"},
];

const board: Leaderboard = {
  benchmark: "human-sxs-image-generation-google",
  url: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  feed: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  terms: "Google DeepMind publishes these comparisons in the Nano Banana 2.1 model card.",
  static: "paper",
  headline: "Google reports overall human preference as Elo. Infographic Design is a separate rating. The published margins have no stated confidence level.",
  parts: {
    design: {"better": "higher", "group": "Ratings", "name": "Infographic Design", "unit": "elo"},
  },
  stats: {
    designMargin: {"name": "Infographic Design reported ±", "note": "The card does not give a confidence level for this margin.", "unit": "elo"},
    overallMargin: {"name": "Overall Preference reported ±", "note": "The card does not give a confidence level for this margin.", "unit": "elo"},
  },
  aliases: {"Nano Banana 2.1 (Thinking)": "gemini-nano-banana-2-1", "Nano Banana 2.1 (No Thinking)": "gemini-nano-banana-2-1", "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)": "gemini-3-1-flash-image", "Gemini 3 Pro Image (“Nano Banana Pro”)": "gemini-3-pro-image-preview-nano-banana-pro"},
  async fetch() {
    await verifyCardTable(board.feed, "Overall Preference", "SxS human eval to get Elo across diverse T2I, Editing on overall preference, design quality, etc. Single sided AutoRater on factuality.", "44dc76acd2300e7a0b2534434e83ecadd38e06eae9fbf3b0aa406e6b516a5ea2");
    return structuredClone(rows);
  },
};
export default board;
