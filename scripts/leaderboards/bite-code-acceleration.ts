// BITE Code Acceleration Benchmark. Tables 1 and 2, section 4.2.
// Percent optimized is the number of successful optimizations across all 5,000 tasks divided by 5,000, expressed as a percentage.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.1387.pdf';
const digest = '43b8250159b8fac3efb39bbb393d2f3239f790832c8c7f7eb2fd5de7ca5a184a';
const board: Leaderboard = {
  benchmark: 'bite-code-acceleration',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.1387/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Percent optimized is the number of successful optimizations across all 5,000 tasks divided by 5,000, expressed as a percentage.",
  parts: {
    "cppOpt": {"name": "C++", "unit": "%", "better": "higher", "group": "Percent optimized"},
    "cppCorrect": {"name": "C++", "unit": "%", "better": "higher", "group": "Percent correct"},
    "cppProgress": {"name": "C++", "unit": "%", "better": "higher", "group": "Acceleration progress"},
    "cOpt": {"name": "C", "unit": "%", "better": "higher", "group": "Percent optimized"},
    "cCorrect": {"name": "C", "unit": "%", "better": "higher", "group": "Percent correct"},
    "cProgress": {"name": "C", "unit": "%", "better": "higher", "group": "Acceleration progress"},
    "goOpt": {"name": "Go", "unit": "%", "better": "higher", "group": "Percent optimized"},
    "goCorrect": {"name": "Go", "unit": "%", "better": "higher", "group": "Percent correct"},
    "goProgress": {"name": "Go", "unit": "%", "better": "higher", "group": "Acceleration progress"},
    "javaOpt": {"name": "Java", "unit": "%", "better": "higher", "group": "Percent optimized"},
    "javaCorrect": {"name": "Java", "unit": "%", "better": "higher", "group": "Percent correct"},
    "javaProgress": {"name": "Java", "unit": "%", "better": "higher", "group": "Acceleration progress"},
    "pythonOpt": {"name": "Python", "unit": "%", "better": "higher", "group": "Percent optimized"},
    "pythonCorrect": {"name": "Python", "unit": "%", "better": "higher", "group": "Percent correct"},
    "pythonProgress": {"name": "Python", "unit": "%", "better": "higher", "group": "Acceleration progress"},
  },
  stats: {
    "cppSpeed": {"name": "C++ speedup (SP)", "unit": "score", "better": "higher", "note": "The ratio uses Table 2’s printed scale, with 100 representing parity."},
    "cSpeed": {"name": "C speedup (SP)", "unit": "score", "better": "higher", "note": "The ratio uses Table 2’s printed scale, with 100 representing parity."},
    "goSpeed": {"name": "Go speedup (SP)", "unit": "score", "better": "higher", "note": "The ratio uses Table 2’s printed scale, with 100 representing parity."},
    "javaSpeed": {"name": "Java speedup (SP)", "unit": "score", "better": "higher", "note": "The ratio uses Table 2’s printed scale, with 100 representing parity."},
    "pythonSpeed": {"name": "Python speedup (SP)", "unit": "score", "better": "higher", "note": "The ratio uses Table 2’s printed scale, with 100 representing parity."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-4", "score": 7.02, "setting": "Direct", "metrics": {"cppProgress": 10.2, "cppOpt": 8.2, "cppSpeed": 27.4, "cppCorrect": 35.6, "cProgress": 11.6, "cOpt": 6.7, "cSpeed": 105.6, "cCorrect": 38.5, "goProgress": 9.6, "goOpt": 3.2, "goSpeed": 104.3, "goCorrect": 17.4, "javaProgress": 13.4, "javaOpt": 12, "javaSpeed": 103.8, "javaCorrect": 28.7, "pythonProgress": 12.4, "pythonOpt": 5, "pythonSpeed": 101.3, "pythonCorrect": 34.5}},
      {"model": "GPT-4", "score": 10.78, "setting": "RAG", "metrics": {"cppProgress": 10.6, "cppOpt": 12.3, "cppSpeed": 151.3, "cppCorrect": 24.8, "cProgress": 13.5, "cOpt": 8.1, "cSpeed": 125.7, "cCorrect": 32.8, "goProgress": 12.5, "goOpt": 6.7, "goSpeed": 136.8, "goCorrect": 13.5, "javaProgress": 14.3, "javaOpt": 18.7, "javaSpeed": 111.2, "javaCorrect": 20.5, "pythonProgress": 13.8, "pythonOpt": 8.1, "pythonSpeed": 108.8, "pythonCorrect": 27.6}},
      {"model": "GPT-4", "score": 21.7, "setting": "CodeRefine", "metrics": {"cppProgress": 33.2, "cppOpt": 24.7, "cppSpeed": 174.3, "cppCorrect": 56.8, "cProgress": 35.2, "cOpt": 16.4, "cSpeed": 213.6, "cCorrect": 54.6, "goProgress": 39.7, "goOpt": 18.7, "goSpeed": 294.6, "goCorrect": 37.4, "javaProgress": 43.4, "javaOpt": 34.2, "javaSpeed": 154.8, "javaCorrect": 56.4, "pythonProgress": 43.4, "pythonOpt": 14.5, "pythonSpeed": 134.4, "pythonCorrect": 47.5}},
      {"model": "GPT-4", "score": 27.78, "setting": "SBLLM", "metrics": {"cppProgress": 41.4, "cppOpt": 32.1, "cppSpeed": 204.2, "cppCorrect": 47.8, "cProgress": 44.6, "cOpt": 19.7, "cSpeed": 225.8, "cCorrect": 48.9, "goProgress": 35.7, "goOpt": 20, "goSpeed": 287.3, "goCorrect": 31.9, "javaProgress": 47.5, "javaOpt": 49.8, "javaSpeed": 174.2, "javaCorrect": 54.3, "pythonProgress": 45.2, "pythonOpt": 17.3, "pythonSpeed": 152.3, "pythonCorrect": 43.5}},
      {"model": "PIE-IFT (Qwen3B)", "score": 16.2, "setting": "Training-based", "metrics": {"cppProgress": 31.3, "cppOpt": 20.3, "cppSpeed": 156.5, "cppCorrect": 44.5, "cProgress": 33.2, "cOpt": 13.4, "cSpeed": 123.6, "cCorrect": 46.3, "goProgress": 26.5, "goOpt": 13.5, "goSpeed": 133.4, "goCorrect": 34.5, "javaProgress": 33.4, "javaOpt": 20.3, "javaSpeed": 126.7, "javaCorrect": 44.8, "pythonProgress": 28.7, "pythonOpt": 13.5, "pythonSpeed": 127.3, "pythonCorrect": 38.5}},
      {"model": "PIE-PerfCond (Qwen3B)", "score": 21.12, "setting": "Training-based", "metrics": {"cppProgress": 34.7, "cppOpt": 28.9, "cppSpeed": 167.5, "cppCorrect": 35.7, "cProgress": 36.8, "cOpt": 17.3, "cSpeed": 187.6, "cCorrect": 40.2, "goProgress": 35.4, "goOpt": 17.5, "goSpeed": 196.7, "goCorrect": 29.7, "javaProgress": 40.2, "javaOpt": 26.5, "javaSpeed": 144.3, "javaCorrect": 40.3, "pythonProgress": 36.5, "pythonOpt": 15.4, "pythonSpeed": 145.4, "pythonCorrect": 33.5}},
      {"model": "ECCO-Execution (Qwen3B)", "score": 27.62, "setting": "Training-based", "metrics": {"cppProgress": 44.3, "cppOpt": 33.7, "cppSpeed": 182.4, "cppCorrect": 46.8, "cProgress": 46.5, "cOpt": 30.8, "cSpeed": 189.7, "cCorrect": 48.2, "goProgress": 42.3, "goOpt": 18.7, "goSpeed": 213.5, "goCorrect": 39.4, "javaProgress": 48.5, "javaOpt": 35.4, "javaSpeed": 153.7, "javaCorrect": 51.6, "pythonProgress": 49.9, "pythonOpt": 19.5, "pythonSpeed": 164.3, "pythonCorrect": 43.2}},
      {"model": "ECCO-Trajectory (Qwen3B)", "score": 17.64, "setting": "Training-based", "metrics": {"cppProgress": 32.7, "cppOpt": 21.6, "cppSpeed": 154.3, "cppCorrect": 64.2, "cProgress": 34.6, "cOpt": 14.7, "cSpeed": 125.7, "cCorrect": 65.3, "goProgress": 28.6, "goOpt": 14.3, "goSpeed": 142.7, "goCorrect": 42.1, "javaProgress": 36.5, "javaOpt": 22.5, "javaSpeed": 131.8, "javaCorrect": 65.4, "pythonProgress": 32.4, "pythonOpt": 15.1, "pythonSpeed": 134.6, "pythonCorrect": 48.7}},
      {"model": "Mercury-DPO (Qwen3B)", "score": 31.08, "setting": "Training-based", "metrics": {"cppProgress": 45.3, "cppOpt": 34.5, "cppSpeed": 193.2, "cppCorrect": 45.7, "cProgress": 47.9, "cOpt": 23.3, "cSpeed": 219.8, "cCorrect": 47.8, "goProgress": 44.7, "goOpt": 25.7, "goSpeed": 294.3, "goCorrect": 36.7, "javaProgress": 52.3, "javaOpt": 53.2, "javaSpeed": 167.7, "javaCorrect": 60.5, "pythonProgress": 49.7, "pythonOpt": 18.7, "pythonSpeed": 166.7, "pythonCorrect": 40.3}},
      {"model": "BITE (Qwen1.5B)", "score": 36.42, "setting": "Training-based", "metrics": {"cppProgress": 59.7, "cppOpt": 37.8, "cppSpeed": 219.4, "cppCorrect": 59.1, "cProgress": 60.4, "cOpt": 26.2, "cSpeed": 265.5, "cCorrect": 60.8, "goProgress": 56.2, "goOpt": 29.3, "goSpeed": 350, "goCorrect": 44.3, "javaProgress": 58.2, "javaOpt": 66.4, "javaSpeed": 198.1, "javaCorrect": 68.4, "pythonProgress": 51.2, "pythonOpt": 22.4, "pythonSpeed": 169.7, "pythonCorrect": 45.8}},
      {"model": "BITE (Qwen3B)", "score": 42.08, "setting": "Training-based", "metrics": {"cppProgress": 69.4, "cppOpt": 42.3, "cppSpeed": 226.5, "cppCorrect": 66.5, "cProgress": 67.3, "cOpt": 32.8, "cSpeed": 314.3, "cCorrect": 70, "goProgress": 61.5, "goOpt": 34.5, "goSpeed": 466.9, "goCorrect": 48.9, "javaProgress": 60.7, "javaOpt": 68.2, "javaSpeed": 198.5, "javaCorrect": 69.2, "pythonProgress": 57.5, "pythonOpt": 32.6, "pythonSpeed": 173.8, "pythonCorrect": 52}},
      {"model": "BITE (StarCoder3B)", "score": 39.3, "setting": "Training-based", "metrics": {"cppProgress": 64.5, "cppOpt": 41.2, "cppSpeed": 224.5, "cppCorrect": 62.7, "cProgress": 65.7, "cOpt": 30, "cSpeed": 336, "cCorrect": 69.2, "goProgress": 58.7, "goOpt": 29.9, "goSpeed": 375.5, "goCorrect": 46, "javaProgress": 63.5, "javaOpt": 71.2, "javaSpeed": 200.6, "javaCorrect": 72.4, "pythonProgress": 55.2, "pythonOpt": 24.2, "pythonSpeed": 179.9, "pythonCorrect": 46.2}},
    ];
    return checked(rows, 12);
  },
};
export default board;
