import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';

// HTML table 0 Rows 3 and header row 0. Eval Methodology and Results, Text-to-Image.

const rows: LeaderboardRow[] = [
  {"model": "Nano Banana 2.1 (Thinking)", "score": 0.521, "setting": "Nano Banana 2.1 card · Thinking"},
  {"model": "Nano Banana 2.1 (No Thinking)", "score": 0.328, "setting": "Nano Banana 2.1 card · No Thinking"},
  {"model": "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)", "score": 0.179, "setting": "Nano Banana 2.1 card · Thinking"},
  {"model": "Gemini 3 Pro Image (“Nano Banana Pro”)", "score": 0.265, "setting": "Nano Banana 2.1 card"},
];

const board: Leaderboard = {
  benchmark: "infographic-factuality-google",
  url: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  feed: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  terms: "Google DeepMind publishes the fractional AutoRater results in the Nano Banana 2.1 model card.",
  static: "paper",
  headline: "Google uses an automated rater to score infographic factuality on a fractional scale. Higher scores indicate greater factual accuracy.",
  aliases: {"Nano Banana 2.1 (Thinking)": "gemini-nano-banana-2-1", "Nano Banana 2.1 (No Thinking)": "gemini-nano-banana-2-1", "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)": "gemini-3-1-flash-image", "Gemini 3 Pro Image (“Nano Banana Pro”)": "gemini-3-pro-image-preview-nano-banana-pro"},
  async fetch() {
    await verifyCardTable(board.feed, "Infographic Factuality", "SxS human eval to get Elo across diverse T2I, Editing on overall preference, design quality, etc. Single sided AutoRater on factuality.", "44dc76acd2300e7a0b2534434e83ecadd38e06eae9fbf3b0aa406e6b516a5ea2");
    return structuredClone(rows);
  },
};
export default board;
