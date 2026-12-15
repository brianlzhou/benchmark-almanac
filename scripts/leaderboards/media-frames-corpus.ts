// Media Frames Corpus. Daffara et al., Tables 2 and 4(b) and Appendix A.4.
// The score is primary frame accuracy on the 6,214-article MFC test split. Supervised results average five seeds. Zero-shot results average three prompt templates at temperature zero.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.starsem-1.7.pdf';
const digest = '7756efcb1286043bae6a304cd8477aae988828a27f85ab7a1552c421536392ae';
const board: Leaderboard = {
  benchmark: 'media-frames-corpus',
  static: 'paper',
  url: 'https://aclanthology.org/2025.starsem-1.7/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is primary frame accuracy on the 6,214-article MFC test split. Supervised results average five seeds. Zero-shot results average three prompt templates at temperature zero.",
  host: "Daffara et al.",
  costPer: "run",
  stats: {
    "f1": {"name": "Global F1", "unit": "%", "better": "higher"},
    "sd": {"name": "Accuracy standard deviation", "unit": "%"},
    "f1sd": {"name": "Global F1 standard deviation", "unit": "%"},
    "kappa": {"name": "Template agreement, Cohen’s kappa", "unit": "score"},
    "kappaSd": {"name": "Kappa standard deviation", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "XLM-RoBERTa-base (MFC fine-tune)", "score": 67, "setting": "Supervised, up to 10 epochs", "trials": 5, "metrics": {"sd": 0, "f1": 68, "f1sd": 0}},
      {"model": "Multilingual-E5-base (MFC fine-tune)", "score": 66, "setting": "Supervised, up to 10 epochs", "trials": 5, "metrics": {"sd": 0, "f1": 67, "f1sd": 1}},
      {"model": "gpt-4o-2024-08-06", "score": 46, "setting": "Zero-shot, temperature 0", "trials": 3, "cost": 96, "metrics": {"f1": 47, "f1sd": 1, "sd": 1, "kappa": 0.69, "kappaSd": 0}},
      {"model": "Qwen2.5-7B-Instruct", "score": 40, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 39, "f1sd": 2, "sd": 1, "kappa": 0.5, "kappaSd": 0}},
      {"model": "Llama-3.1-8B-Instruct", "score": 37, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 35, "f1sd": 2, "sd": 2}},
      {"model": "gemma-3-4b-it", "score": 37, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 34, "f1sd": 1, "sd": 3}},
      {"model": "Qwen2.5-3B-Instruct", "score": 30, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 30, "f1sd": 5, "sd": 4}},
      {"model": "Llama-3.2-3B-Instruct", "score": 27, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 16, "f1sd": 12, "sd": 9}},
      {"model": "Qwen2.5-1.5B-Instruct", "score": 23, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 21, "f1sd": 12, "sd": 11}},
      {"model": "Llama-3.2-1B-Instruct", "score": 12, "setting": "Zero-shot, temperature 0", "trials": 3, "metrics": {"f1": 6, "f1sd": 6, "sd": 7}},
    ];
    return checked(rows, 10);
  },
};
export default board;
