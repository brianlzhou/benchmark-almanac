// Commonsense Reasoning and Moral Understanding in Children’s Stories. Tables 3 and 4, sections 4, 5 and 7.
// The authors weight commonsense accuracy at 40% and moral understanding accuracy at 60%. The scores follow the official track tables.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.ccl-3.39.pdf';
const digest = '40886c3993b76efcb4966b8b2aef4decb89e28cb9d3bb1b05b4dc6a3ad1129a2';
const board: Leaderboard = {
  benchmark: 'crmus',
  static: 'paper',
  url: 'https://aclanthology.org/2024.ccl-3.39/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The authors weight commonsense accuracy at 40% and moral understanding accuracy at 60%. The scores follow the official track tables.",
  parts: {
    "cr": {"name": "Commonsense reasoning", "unit": "%", "better": "higher"},
    "mu": {"name": "Moral understanding", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GLM-3-Turbo", "score": 61.15, "setting": "Track 1, baseline", "metrics": {"cr": 68.79, "mu": 56.06}},
      {"model": "chinese-alpaca-2-7b-hf", "score": 32.4, "setting": "Track 2, baseline", "metrics": {"cr": 31.15, "mu": 33.24}},
      {"model": "GPT-4", "score": 79.27, "setting": "Track 1, majority vote and GPT-4 confirmation", "submitter": "holoflow", "models": ["GPT-4", "ERNIE-4", "Qwen-Max"], "metrics": {"cr": 86.52, "mu": 74.43}},
      {"model": "Internlm2-Chat-7B (ZZU NLP LoRA)", "score": 74.38, "setting": "Track 2, task-specific LoRA with augmentation", "submitter": "ZZU NLP", "metrics": {"cr": 72.87, "mu": 75.38}},
    ];
    return checked(rows, 4);
  },
};
export default board;
