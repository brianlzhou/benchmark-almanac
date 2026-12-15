import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';

// HTML table 1 Rows 1, 2, 3, 4, 5, 6, 7 and header row 0. Eval Methodology and Results, Editing.

const rows: LeaderboardRow[] = [
  {"metrics": {"generalMargin": 12, "mask": 1049, "maskMargin": 15, "multi": 1106, "multiMargin": 14, "product": 1024, "productMargin": 18, "reference": 1066, "referenceMargin": 22, "single": 1028, "singleMargin": 14, "stylization": 1062, "stylizationMargin": 20}, "model": "Nano Banana 2.1 (Thinking)", "score": 1026, "setting": "Nano Banana 2.1 card · Thinking"},
  {"metrics": {"generalMargin": 15, "mask": 1042, "maskMargin": 16, "multi": 1068, "multiMargin": 14, "product": 981, "productMargin": 18, "reference": 1041, "referenceMargin": 20, "single": 1021, "singleMargin": 14, "stylization": 1036, "stylizationMargin": 17}, "model": "Nano Banana 2.1 (No Thinking)", "score": 980, "setting": "Nano Banana 2.1 card · No Thinking"},
  {"metrics": {"generalMargin": 11, "mask": 965, "maskMargin": 12, "multi": 978, "multiMargin": 10, "product": 955, "productMargin": 22, "reference": 988, "referenceMargin": 13, "single": 981, "singleMargin": 10, "stylization": 991, "stylizationMargin": 12}, "model": "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)", "score": 938, "setting": "Nano Banana 2.1 card · Thinking"},
  {"metrics": {"generalMargin": 10, "mask": 927, "maskMargin": 12, "multi": 1011, "multiMargin": 10, "product": 965, "productMargin": 14, "reference": 989, "referenceMargin": 12, "single": 991, "singleMargin": 9, "stylization": 990, "stylizationMargin": 12}, "model": "Gemini 3 Pro Image (“Nano Banana Pro”)", "score": 939, "setting": "Nano Banana 2.1 card"},
];

const board: Leaderboard = {
  benchmark: "human-sxs-image-editing-google",
  url: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  feed: "https://deepmind.google/models/model-cards/nano-banana-2-1/",
  terms: "Google DeepMind publishes the General Editing comparison in its Nano Banana 2.1 model card.",
  static: "paper",
  headline: "Google reports General Editing Elo within the Nano Banana 2.1 comparison. The card reports margins without stating a confidence level.",
  parts: {
    single: {"name": "Single-Character Consistency", "unit": "elo", "group": "Ratings", "better": "higher"},
    multi: {"name": "Multi-Character Consistency", "unit": "elo", "group": "Ratings", "better": "higher"},
    mask: {"name": "Mask/Ink-Based Editing", "unit": "elo", "group": "Ratings", "better": "higher"},
    product: {"name": "Product Consistency", "unit": "elo", "group": "Ratings", "better": "higher"},
    stylization: {"name": "Stylization", "unit": "elo", "group": "Ratings", "better": "higher"},
    reference: {"name": "Multi-Reference Editing", "unit": "elo", "group": "Ratings", "better": "higher"},
  },
  stats: {
    generalMargin: {"name": "General Editing reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    singleMargin: {"name": "Single-Character Consistency reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    multiMargin: {"name": "Multi-Character Consistency reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    maskMargin: {"name": "Mask/Ink-Based Editing reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    productMargin: {"name": "Product Consistency reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    stylizationMargin: {"name": "Stylization reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
    referenceMargin: {"name": "Multi-Reference Editing reported ±", "unit": "elo", "note": "The card does not give a confidence level for this margin."},
  },
  aliases: {"Nano Banana 2.1 (Thinking)": "gemini-nano-banana-2-1", "Nano Banana 2.1 (No Thinking)": "gemini-nano-banana-2-1", "Gemini 3.1 Flash Image (“Nano Banana 2” Thinking)": "gemini-3-1-flash-image", "Gemini 3 Pro Image (“Nano Banana Pro”)": "gemini-3-pro-image-preview-nano-banana-pro"},
  async fetch() {
    await verifyCardTable(board.feed, "General Editing", "SxS human eval to get Elo across diverse T2I, Editing on overall preference, design quality, etc. Single sided AutoRater on factuality.", "220cabf1d9b5f77705fba0126a512ebcf3898e0d03065ae1d41d920f13d90529");
    return structuredClone(rows);
  },
};
export default board;
