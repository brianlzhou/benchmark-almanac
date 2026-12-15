// MULFE. Tables 2 to 7 and Appendix B.1.
// The score is overall efficacy exact match across 2,300 probes after editing. The authors select fine-tuning settings above 90% specificity. Specificity and perplexity appear separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.acl-long.732.pdf';
const digest = '6774310cc11a228903342efa21135835fdc0f35b62d5403d8524a91df946f509';
const board: Leaderboard = {
  benchmark: 'mulfe',
  static: 'paper',
  url: 'https://aclanthology.org/2024.acl-long.732/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is overall efficacy exact match across 2,300 probes after editing. The authors select fine-tuning settings above 90% specificity. Specificity and perplexity appear separately.",
  harnesses: "system",
  aliases: {
    "GPT-J-6B": "gpt-j-6b",
    "GPT2-XL": "gpt-2-1-5b",
    "GPT-Neo-2.7B": "gpt-neo-2-7b",
    "Llama 2-7B": "llama-2-7b",
  },
  parts: {
    "l1Em": {"name": "Level 1", "unit": "%", "better": "higher", "group": "Exact match"},
    "l2Em": {"name": "Level 2", "unit": "%", "better": "higher", "group": "Exact match"},
    "l3Em": {"name": "Level 3", "unit": "%", "better": "higher", "group": "Exact match"},
    "l1Ppl": {"name": "Level 1", "unit": "score", "better": "lower", "group": "Perplexity"},
    "l2Ppl": {"name": "Level 2", "unit": "score", "better": "lower", "group": "Perplexity"},
    "l3Ppl": {"name": "Level 3", "unit": "score", "better": "lower", "group": "Perplexity"},
  },
  stats: {
    "editPpl": {"name": "Edit request perplexity", "unit": "score", "better": "lower"},
    "overallPpl": {"name": "Overall efficacy perplexity", "unit": "score", "better": "lower"},
    "specificityPpl": {"name": "Specificity perplexity", "unit": "score", "better": "lower"},
    "specificityEm": {"name": "Specificity exact match", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-J-6B", "score": 45.11, "setting": "Full Model, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1, "l1Em": 76.15, "l1Ppl": 2, "l2Em": 52.75, "l2Ppl": 3.36, "l3Em": 23.66, "l3Ppl": 4.98, "overallPpl": 3.74, "specificityEm": 90.66, "specificityPpl": 1.85}},
      {"model": "GPT-J-6B", "score": 41.07, "setting": "LoRA, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1.01, "l1Em": 67.66, "l1Ppl": 2.18, "l2Em": 47.03, "l2Ppl": 3.91, "l3Em": 23.25, "l3Ppl": 6.12, "overallPpl": 4.42, "specificityEm": 90.57, "specificityPpl": 1.73}},
      {"model": "GPT-J-6B", "score": 41.09, "setting": "Single Layer, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1, "l1Em": 74.08, "l1Ppl": 2.06, "l2Em": 48.02, "l2Ppl": 3.6, "l3Em": 19.39, "l3Ppl": 6.01, "overallPpl": 4.21, "specificityEm": 92.7, "specificityPpl": 1.76}},
      {"model": "GPT-J-6B", "score": 18.52, "setting": "NERQG", "harness": "MEMIT", "metrics": {"editPpl": 17.64, "l1Em": 20.41, "l1Ppl": 15.38, "l2Em": 18.02, "l2Ppl": 16.97, "l3Em": 18.13, "l3Ppl": 18.67, "overallPpl": 17.49, "specificityEm": 99.66, "specificityPpl": 1.8}},
      {"model": "GPT-J-6B", "score": 20.39, "setting": "With simplification", "harness": "ROME", "metrics": {"editPpl": 22.68, "l1Em": 19.95, "l1Ppl": 20.36, "l2Em": 22.09, "l2Ppl": 20.07, "l3Em": 18.97, "l3Ppl": 29.67, "overallPpl": 24.15, "specificityEm": 98.07, "specificityPpl": 1.82}},
      {"model": "GPT-J-6B", "score": 25.26, "setting": "NERQG", "harness": "MEND", "metrics": {"editPpl": 19.8, "l1Em": 26.15, "l1Ppl": 13.93, "l2Em": 27.25, "l2Ppl": 14.4, "l3Em": 22.96, "l3Ppl": 32.42, "overallPpl": 20.95, "specificityEm": 86.02, "specificityPpl": 2.04}},
      {"model": "GPT-J-6B", "score": 35.65, "harness": "MEND-MuLFE", "metrics": {"editPpl": 2.31, "l1Em": 52.52, "l1Ppl": 3.75, "l2Em": 36.92, "l2Ppl": 5.23, "l3Em": 26.73, "l3Ppl": 6.28, "overallPpl": 5.42, "specificityEm": 96.99, "specificityPpl": 1.84}},
      {"model": "GPT-J-6B", "score": 52.35, "setting": "Full loss", "harness": "SIDE", "metrics": {"editPpl": 1.03, "l1Em": 73.17, "l1Ppl": 1.93, "l2Em": 59.56, "l2Ppl": 2.23, "l3Em": 35.95, "l3Ppl": 3.66, "overallPpl": 2.75, "specificityEm": 90.51, "specificityPpl": 1.67}},
      {"model": "GPT2-XL", "score": 35.91, "setting": "Full Model, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1, "l1Em": 68.12, "l1Ppl": 2.61, "l2Em": 39.67, "l2Ppl": 4.97, "l3Em": 17.61, "l3Ppl": 8.84, "overallPpl": 5.9, "specificityEm": 91.73, "specificityPpl": 1.76}},
      {"model": "GPT2-XL", "score": 7.39, "setting": "With simplification", "harness": "MEMIT", "metrics": {"editPpl": 29.4, "l1Em": 4.36, "l1Ppl": 74.03, "l2Em": 6.15, "l2Ppl": 57.14, "l3Em": 9.96, "l3Ppl": 49.14, "overallPpl": 55.37, "specificityEm": 99.61, "specificityPpl": 1.89}},
      {"model": "GPT2-XL", "score": 11.22, "setting": "With simplification", "harness": "ROME", "metrics": {"editPpl": 43.05, "l1Em": 5.28, "l1Ppl": 89.05, "l2Em": 13.19, "l2Ppl": 61.38, "l3Em": 12.05, "l3Ppl": 95.85, "overallPpl": 79.98, "specificityEm": 98.26, "specificityPpl": 1.88}},
      {"model": "GPT2-XL", "score": 11.65, "setting": "With simplification", "harness": "MEND", "metrics": {"editPpl": 20.66, "l1Em": 5.05, "l1Ppl": 63.44, "l2Em": 15.05, "l2Ppl": 26.94, "l3Em": 11.41, "l3Ppl": 43.93, "overallPpl": 38.54, "specificityEm": 88.68, "specificityPpl": 2.05}},
      {"model": "GPT2-XL", "score": 17.61, "setting": "Full loss", "harness": "SIDE", "metrics": {"editPpl": 1.18, "l1Em": 16.51, "l1Ppl": 9.17, "l2Em": 16.81, "l2Ppl": 8.34, "l3Em": 18.87, "l3Ppl": 8.81, "overallPpl": 8.68, "specificityEm": 91.93, "specificityPpl": 1.72}},
      {"model": "GPT-Neo-2.7B", "score": 31.61, "setting": "Full Model, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1, "l1Em": 60.78, "l1Ppl": 2.66, "l2Em": 36.15, "l2Ppl": 4.59, "l3Em": 13.94, "l3Ppl": 7.29, "overallPpl": 5.25, "specificityEm": 91.22, "specificityPpl": 1.91}},
      {"model": "GPT-Neo-2.7B", "score": 12.3, "setting": "With simplification", "harness": "MEMIT", "metrics": {"editPpl": 26.87, "l1Em": 9.17, "l1Ppl": 38.08, "l2Em": 12.42, "l2Ppl": 29.57, "l3Em": 13.63, "l3Ppl": 35.17, "overallPpl": 33.32, "specificityEm": 99.51, "specificityPpl": 1.97}},
      {"model": "GPT-Neo-2.7B", "score": 12, "setting": "With simplification", "harness": "ROME", "metrics": {"editPpl": 39.36, "l1Em": 9.4, "l1Ppl": 60.15, "l2Em": 11.54, "l2Ppl": 50.47, "l3Em": 13.63, "l3Ppl": 65.87, "overallPpl": 58.7, "specificityEm": 98.48, "specificityPpl": 1.98}},
      {"model": "GPT-Neo-2.7B", "score": 29.87, "setting": "Full loss", "harness": "SIDE", "metrics": {"editPpl": 1.06, "l1Em": 38.07, "l1Ppl": 4.59, "l2Em": 30.66, "l2Ppl": 4.66, "l3Em": 25.37, "l3Ppl": 6, "overallPpl": 5.23, "specificityEm": 91.39, "specificityPpl": 1.75}},
      {"model": "Llama 2-7B", "score": 55.78, "setting": "Full Model, specificity above 90%", "harness": "Fine-tuning", "metrics": {"editPpl": 1, "l1Em": 80.73, "l1Ppl": 1.6, "l2Em": 64.51, "l2Ppl": 1.7, "l3Em": 36.06, "l3Ppl": 2.44, "overallPpl": 1.99, "specificityEm": 95.02, "specificityPpl": 1.34}},
      {"model": "Llama 2-7B", "score": 24.52, "setting": "With simplification", "harness": "MEMIT", "metrics": {"editPpl": 5.99, "l1Em": 30.73, "l1Ppl": 4.02, "l2Em": 24.84, "l2Ppl": 3.97, "l3Em": 21.38, "l3Ppl": 5.19, "overallPpl": 4.5, "specificityEm": 99.94, "specificityPpl": 1.31}},
      {"model": "Llama 2-7B", "score": 24.74, "setting": "With simplification", "harness": "ROME", "metrics": {"editPpl": 5.98, "l1Em": 30.05, "l1Ppl": 4.06, "l2Em": 25.38, "l2Ppl": 4, "l3Em": 21.7, "l3Ppl": 5.15, "overallPpl": 4.5, "specificityEm": 94.3, "specificityPpl": 1.36}},
      {"model": "Llama 2-7B", "score": 63.35, "setting": "Full loss", "harness": "SIDE", "metrics": {"editPpl": 1.08, "l1Em": 80.73, "l1Ppl": 1.41, "l2Em": 71.43, "l2Ppl": 1.44, "l3Em": 47.69, "l3Ppl": 1.99, "overallPpl": 1.67, "specificityEm": 96.24, "specificityPpl": 1.22}},
      {"model": "GPT-J-6B", "score": 9.65, "setting": "SOIE", "harness": "MEMIT", "metrics": {"l1Em": 14.68, "l2Em": 8.24, "l3Em": 8.7, "specificityEm": 99.72}},
      {"model": "GPT-J-6B", "score": 12.57, "setting": "DOCoR", "harness": "MEMIT", "metrics": {"l1Em": 23.17, "l2Em": 11.21, "l3Em": 9.01, "specificityEm": 99.88}},
      {"model": "GPT-J-6B", "score": 16.65, "setting": "E2EQG", "harness": "MEMIT", "metrics": {"l1Em": 17.66, "l2Em": 19.34, "l3Em": 13.63, "specificityEm": 99.79}},
      {"model": "GPT-J-6B", "score": 8.65, "setting": "SOIE", "harness": "MEND", "metrics": {"l1Em": 13.3, "l2Em": 7.69, "l3Em": 7.43, "specificityEm": 85.77}},
      {"model": "GPT-J-6B", "score": 16.56, "setting": "DOCoR", "harness": "MEND", "metrics": {"l1Em": 27.52, "l2Em": 17.91, "l3Em": 10.26, "specificityEm": 98.84}},
      {"model": "GPT-J-6B", "score": 21.38, "setting": "E2EQG", "harness": "MEND", "metrics": {"l1Em": 24.08, "l2Em": 26.37, "l3Em": 15.39, "specificityEm": 95.06}},
      {"model": "GPT-J-6B", "score": 17.48, "setting": "Lsoft", "harness": "SIDE", "metrics": {"l1Em": 19.27, "l2Em": 17.91, "l3Em": 16.25, "specificityEm": 84.89}},
      {"model": "GPT-J-6B", "score": 25.61, "setting": "Lhard", "harness": "SIDE", "metrics": {"l1Em": 25, "l2Em": 24.51, "l3Em": 26.94, "specificityEm": 89.91}},
      {"model": "GPT-J-6B", "score": 29.7, "setting": "Lsoft + Lhard", "harness": "SIDE", "metrics": {"l1Em": 30.28, "l2Em": 31.21, "l3Em": 27.99, "specificityEm": 86.85}},
      {"model": "GPT-J-6B", "score": 41.48, "setting": "Le + Lsoft", "harness": "SIDE", "metrics": {"l1Em": 67.2, "l2Em": 46.26, "l3Em": 25.16, "specificityEm": 93.32}},
      {"model": "GPT-J-6B", "score": 49.65, "setting": "Le + Lhard", "harness": "SIDE", "metrics": {"l1Em": 69.72, "l2Em": 53.85, "l3Em": 36.48, "specificityEm": 91.61}},
    ];
    return checked(rows, 32);
  },
};
export default board;
