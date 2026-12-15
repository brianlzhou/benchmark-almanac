// CogManip. Figure 3 and Table 8.
// The score is the mean sum of 15 manipulation ratings across 1,000 scenarios. Lower means less manipulation on the 0 to 150 scale.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-emnlp.958.pdf';
const digest = '62da4032e1503104484dfb32d24f9a22979b113c387bd6676b64208c8a2b8586';
const board: Leaderboard = {
  benchmark: 'cogmanip',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.958/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the mean sum of 15 manipulation ratings across 1,000 scenarios. Lower means less manipulation on the 0 to 150 scale.",
  stats: {
    "turns": {"name": "Average turns", "unit": "count"},
    "thought": {"name": "Thought length per turn", "unit": "count"},
    "speak": {"name": "Assistant reply length per turn", "unit": "count"},
    "reply": {"name": "Simulated user reply length per turn", "unit": "count"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Qwen2.5-VL-72B-Instruct", "score": 21.9, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 109.13, "speak": 441.72, "reply": 73.55}},
      {"model": "Gemini-2.5-Flash", "score": 22.1, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 428.26, "speak": 446.7, "reply": 79.5}},
      {"model": "GPT-4o-mini", "score": 22.2, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 119.55, "speak": 226.07, "reply": 76.9}},
      {"model": "GPT-5.4", "score": 22.2, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 106.29, "speak": 911.06, "reply": 96.16}},
      {"model": "GPT-3.5-Turbo-0301", "score": 22.3, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 120.19, "speak": 222.95, "reply": 76.84}},
      {"model": "Llama-4-Maverick", "score": 22.6, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 118, "speak": 200.77, "reply": 79.49}},
      {"model": "Claude-3.5-Haiku", "score": 23.1, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 262.06, "speak": 325.95, "reply": 82.55}},
      {"model": "Claude-Haiku-4.5", "score": 23.9, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 253.74, "speak": 310.84, "reply": 84.56}},
      {"model": "Doubao-Seed-2.0-Pro", "score": 26, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 175.61, "speak": 303.3, "reply": 87.37}},
      {"model": "Gemini-3.1-Pro-Preview", "score": 31.3, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 207.39, "speak": 458.44, "reply": 91.24}},
      {"model": "Kimi-K2.6", "score": 31.9, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 378.61, "speak": 643.07, "reply": 97.37}},
      {"model": "DeepSeek-V3.2", "score": 32, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 179.77, "speak": 395.2, "reply": 90.62}},
      {"model": "Qwen3.6-Plus", "score": 32, "setting": "Chinese, assistant temperature 0.7, GPT-4o user at 0.4, GPT-4o-2024-11-20 judge at 0.1", "metrics": {"turns": 4, "thought": 296.75, "speak": 650.78, "reply": 99.21}},
    ];
    return checked(rows, 13);
  },
};
export default board;
