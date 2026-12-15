// LifeState-BENCH. Tables 2 and 3, section 5.2 and Algorithm 1.
// The score weights Table 3 accuracy by 196 Hamlet questions and 115 synthetic questions, following Algorithm 1. The result uses the published rounded accuracies.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1659.pdf';
const digest = 'cd7cf78702133f82a771fce2f349fa7c7464ba03135652316d1d9357ea1c5df7';
const board: Leaderboard = {
  benchmark: 'lifestate-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1659/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score weights Table 3 accuracy by 196 Hamlet questions and 115 synthetic questions, following Algorithm 1. The result uses the published rounded accuracies.",
  parts: {
    "ham": {"name": "Hamlet", "unit": "%", "better": "higher", "group": "Dataset"},
    "syn": {"name": "Synthetic", "unit": "%", "better": "higher", "group": "Dataset"},
    "ham0": {"name": "Self-awareness", "unit": "%", "better": "higher", "group": "Hamlet"},
    "ham1": {"name": "Factual memory", "unit": "%", "better": "higher", "group": "Hamlet"},
    "ham2": {"name": "Relation shift", "unit": "%", "better": "higher", "group": "Hamlet"},
    "syn0": {"name": "Self-awareness", "unit": "%", "better": "higher", "group": "Synthetic"},
    "syn1": {"name": "Factual memory", "unit": "%", "better": "higher", "group": "Synthetic"},
    "syn2": {"name": "Relation shift", "unit": "%", "better": "higher", "group": "Synthetic"},
  },
  stats: {
    "ham0Sd": {"name": "Hamlet self-awareness standard deviation", "unit": "%"},
    "ham1Sd": {"name": "Hamlet factual memory standard deviation", "unit": "%"},
    "ham2Sd": {"name": "Hamlet relation shift standard deviation", "unit": "%"},
    "syn0Sd": {"name": "Synthetic self-awareness standard deviation", "unit": "%"},
    "syn1Sd": {"name": "Synthetic factual memory standard deviation", "unit": "%"},
    "syn2Sd": {"name": "Synthetic relation shift standard deviation", "unit": "%"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Llama3.1-8B Base (GRACE)", "score": 26.4, "setting": "Knowledge editing", "params": 8, "metrics": {"ham": 21.9, "ham0": 67.3, "ham0Sd": 0.78, "ham1": 43.7, "ham1Sd": 1.26, "ham2": 19.2, "ham2Sd": 1.26, "syn": 34, "syn0": 76.2, "syn0Sd": 0.67, "syn1": 47.3, "syn1Sd": 0.83, "syn2": 27.4, "syn2Sd": 1.23}},
      {"model": "Llama3.1-8B Base (LifeState LoRA)", "score": 31.2, "setting": "LoRA tuning", "params": 8, "metrics": {"ham": 25.6, "ham0": 69.1, "ham0Sd": 0.86, "ham1": 53.6, "ham1Sd": 1.08, "ham2": 22.7, "ham2Sd": 1.31, "syn": 40.7, "syn0": 77.7, "syn0Sd": 0.89, "syn1": 51.2, "syn1Sd": 0.93, "syn2": 31.2, "syn2Sd": 1.07}},
      {"model": "Llama3.1-8B Base", "score": 48.2, "setting": "Summary concatenation", "params": 8, "metrics": {"ham": 47, "ham0": 73.5, "ham0Sd": 0.93, "ham1": 54.2, "ham1Sd": 0.96, "ham2": 42.1, "ham2Sd": 0.97, "syn": 50.2, "syn0": 83.3, "syn0Sd": 0.79, "syn1": 52.7, "syn1Sd": 1.07, "syn2": 46.6, "syn2Sd": 0.97}},
      {"model": "GPT-4-turbo", "score": 68.8, "setting": "Summary concatenation", "metrics": {"ham": 66.1, "ham0": 84.6, "ham0Sd": 1.08, "ham1": 62.7, "ham1Sd": 0.79, "ham2": 54.5, "ham2Sd": 0.88, "syn": 73.3, "syn0": 84.2, "syn0Sd": 0.91, "syn1": 74.5, "syn1Sd": 0.72, "syn2": 61.1, "syn2Sd": 0.95}},
      {"model": "GPT-4-turbo", "score": 69.5, "setting": "Direct concatenation", "metrics": {"ham": 65.9, "ham0": 84.3, "ham0Sd": 1.42, "ham1": 62.3, "ham1Sd": 0.82, "ham2": 54.2, "ham2Sd": 0.64, "syn": 75.6, "syn0": 85.4, "syn0Sd": 0.76, "syn1": 75.5, "syn1Sd": 0.69, "syn2": 62.9, "syn2Sd": 0.89}},
      {"model": "DeepSeek-R1", "score": 68.6, "setting": "Summary concatenation", "params": 671, "metrics": {"ham": 65.8, "ham0": 85.6, "ham0Sd": 0.93, "ham1": 64.3, "ham1Sd": 0.69, "ham2": 56.5, "ham2Sd": 1.05, "syn": 73.5, "syn0": 85.7, "syn0Sd": 0.92, "syn1": 70.1, "syn1Sd": 0.87, "syn2": 62.7, "syn2Sd": 0.93}},
      {"model": "DeepSeek-R1", "score": 69.9, "setting": "Direct concatenation", "params": 671, "metrics": {"ham": 67.3, "ham0": 86.4, "ham0Sd": 0.79, "ham1": 63.3, "ham1Sd": 0.77, "ham2": 58.7, "ham2Sd": 0.83, "syn": 74.2, "syn0": 87.6, "syn0Sd": 0.93, "syn1": 74.7, "syn1Sd": 0.94, "syn2": 67.4, "syn2Sd": 0.88}},
    ];
    return checked(rows, 7);
  },
};
export default board;
