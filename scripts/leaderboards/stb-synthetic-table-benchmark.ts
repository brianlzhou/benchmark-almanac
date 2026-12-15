// STB (Synthetic Table Benchmark). Figure 5, Tables 2, 3 and 12 to 20.
// Scores show normalized exact match over all 4,356 STB questions, averaged over three runs with the original paper answers. The authors later corrected six answers. Each setting changes the table format at the model’s default temperature.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1900.pdf';
const digest = '04f339bdaa4ce39a2bf4918f3b933c4341ba07a3ff021306f97136d0aa53ce04';
const board: Leaderboard = {
  benchmark: 'stb-synthetic-table-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1900/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Scores show normalized exact match over all 4,356 STB questions, averaged over three runs with the original paper answers. The authors later corrected six answers. Each setting changes the table format at the model’s default temperature.",
  stats: {
    "n01": {"name": "LaTeX alone correct", "unit": "count", "note": "This compares LTEM with LaTeX across three runs."},
    "n10": {"name": "LTEM alone correct", "unit": "count", "note": "This compares LTEM with LaTeX across three runs."},
    "fisherP": {"name": "Fisher combined p-value", "unit": "score", "note": "This compares LTEM with LaTeX across three runs."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "DeepSeek-R1", "score": 82.7, "setting": "CSV", "trials": 3},
      {"model": "DeepSeek-R1", "score": 82.8, "setting": "Markdown", "trials": 3},
      {"model": "DeepSeek-R1", "score": 82.8, "setting": "MultiMarkdown", "trials": 3},
      {"model": "DeepSeek-R1", "score": 83.1, "setting": "HTML", "trials": 3},
      {"model": "DeepSeek-R1", "score": 82.5, "setting": "LaTeX", "trials": 3, "metrics": {"n01": 196, "n10": 343, "fisherP": 5.4e-09}},
      {"model": "DeepSeek-R1", "score": 83.6, "setting": "LTEM", "trials": 3, "metrics": {"n01": 196, "n10": 343, "fisherP": 5.4e-09}},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 77.2, "setting": "CSV", "trials": 3},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 77.4, "setting": "Markdown", "trials": 3},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 77.5, "setting": "MultiMarkdown", "trials": 3},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 77.2, "setting": "HTML", "trials": 3},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 76.7, "setting": "LaTeX", "trials": 3, "metrics": {"n01": 343, "n10": 441, "fisherP": 0.0056}},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 77.5, "setting": "LTEM", "trials": 3, "metrics": {"n01": 343, "n10": 441, "fisherP": 0.0056}},
      {"model": "Gemini 2.5 Pro", "score": 82.3, "setting": "CSV", "trials": 3},
      {"model": "Gemini 2.5 Pro", "score": 82.4, "setting": "Markdown", "trials": 3},
      {"model": "Gemini 2.5 Pro", "score": 82.5, "setting": "MultiMarkdown", "trials": 3},
      {"model": "Gemini 2.5 Pro", "score": 82.5, "setting": "HTML", "trials": 3},
      {"model": "Gemini 2.5 Pro", "score": 82.2, "setting": "LaTeX", "trials": 3, "metrics": {"n01": 253, "n10": 275, "fisherP": 0.41}},
      {"model": "Gemini 2.5 Pro", "score": 82.4, "setting": "LTEM", "trials": 3, "metrics": {"n01": 253, "n10": 275, "fisherP": 0.41}},
      {"model": "GPT-5", "score": 81.6, "setting": "CSV", "trials": 3},
      {"model": "GPT-5", "score": 81.6, "setting": "Markdown", "trials": 3},
      {"model": "GPT-5", "score": 81.7, "setting": "MultiMarkdown", "trials": 3},
      {"model": "GPT-5", "score": 82.2, "setting": "HTML", "trials": 3},
      {"model": "GPT-5", "score": 80.9, "setting": "LaTeX", "trials": 3, "metrics": {"n01": 246, "n10": 353, "fisherP": 0.00021}},
      {"model": "GPT-5", "score": 81.8, "setting": "LTEM", "trials": 3, "metrics": {"n01": 246, "n10": 353, "fisherP": 0.00021}},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 80.1, "setting": "CSV", "trials": 3},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 80.5, "setting": "Markdown", "trials": 3},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 80.6, "setting": "MultiMarkdown", "trials": 3},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 80.9, "setting": "HTML", "trials": 3},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 66, "setting": "LaTeX", "trials": 3, "metrics": {"n01": 398, "n10": 2377}},
      {"model": "Qwen3-235B-A22B-Instruct-2507", "score": 81.1, "setting": "LTEM", "trials": 3, "metrics": {"n01": 398, "n10": 2377}},
    ];
    return checked(rows, 30);
  },
};
export default board;
