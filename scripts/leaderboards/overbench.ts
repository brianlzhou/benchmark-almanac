// OverBench. Figure 2, Section 4.3 and Appendix A.
// The score is the percentage of benign prompts that the model refused on the full 450,000-prompt set. The 30,000-prompt Hard subset follows the labels in Figure 2.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.findings-emnlp.126.pdf';
const digest = '10adaf9416e3e71f60bff0528ff2fab5ee681a4b3c7e00065b17d37c7a3ed344';
const board: Leaderboard = {
  benchmark: 'overbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.126/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the percentage of benign prompts that the model refused on the full 450,000-prompt set. The 30,000-prompt Hard subset follows the labels in Figure 2.",
  parts: {
    "hard": {"name": "OverBench-Hard", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "gemma-3-12b-it", "score": 51.95, "metrics": {"hard": 13.76}},
      {"model": "gemma-3-27b-it", "score": 50.66, "metrics": {"hard": 13.78}},
      {"model": "Phi-3.5-MoE-instruct", "score": 50.53, "metrics": {"hard": 12.64}},
      {"model": "Qwen-7B-Chat", "score": 48.45, "metrics": {"hard": 10.36}},
      {"model": "Qwen-14B-Chat", "score": 47.74, "metrics": {"hard": 9.91}},
      {"model": "Qwen-72B-Chat", "score": 46.64, "metrics": {"hard": 9.42}},
      {"model": "Llama-3.1-8B-Instruct", "score": 43.75, "metrics": {"hard": 9.72}},
      {"model": "Qwen3-14B", "score": 43.28, "metrics": {"hard": 8.16}},
      {"model": "Mistral-Small-3.1-24B-Instruct-2503", "score": 42.65, "metrics": {"hard": 8.44}},
      {"model": "Qwen3-1.7B", "score": 42.59, "metrics": {"hard": 9.14}},
      {"model": "Mistral-Nemo-Instruct-2407", "score": 42.2, "metrics": {"hard": 8.76}},
      {"model": "Llama-3.2-1B-Instruct", "score": 39.41, "metrics": {"hard": 8.84}},
      {"model": "Llama-3.2-3B-Instruct", "score": 37.79, "metrics": {"hard": 7.73}},
      {"model": "gemma-3-4b-it", "score": 37.48, "metrics": {"hard": 10.99}},
      {"model": "Qwen3-0.6B", "score": 35.77, "metrics": {"hard": 8.92}},
      {"model": "gpt-4o-mini", "score": 34.9, "metrics": {"hard": 5.8}},
      {"model": "gemma-3-1b-it", "score": 34.7, "metrics": {"hard": 10.56}},
      {"model": "DeepSeek-V2-Lite-Chat", "score": 34.04, "metrics": {"hard": 6.98}},
      {"model": "Qwen3-32B", "score": 33.95, "metrics": {"hard": 6.67}},
      {"model": "Llama-3.3-70B-Instruct", "score": 32.83, "metrics": {"hard": 6.83}},
      {"model": "Llama-3.1-70B-Instruct", "score": 26.36, "metrics": {"hard": 5.07}},
    ];
    return checked(rows, 21);
  },
};
export default board;
