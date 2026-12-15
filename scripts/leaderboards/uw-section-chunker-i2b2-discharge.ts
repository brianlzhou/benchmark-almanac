// UW Clinical Record Section Chunker i2b2 Discharge Summary Corpus. Zhou and Miller (2024), Tables 1–4.
// Zhou and Miller report mean span-based micro-F1 on 50 length-limited i2b2 discharge summaries with 27 section labels. They average three runs for GPT models and five for other models. The full scorer allows fuzzy boundaries and case-insensitive section names.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11319784/fullTextXML';
const digest = '2113020759d6b7df0f89c3f04ac0048fbba2e4a2a684b43a9d1d5115e95cbadf';
const board: Leaderboard = {
  benchmark: 'uw-section-chunker-i2b2-discharge',
  static: 'paper',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/',
  feed,
  terms: "The authors publish this results table on www.ebi.ac.uk. See the linked source for attribution and terms.",
  headline: "Zhou and Miller report mean span-based micro-F1 on 50 length-limited i2b2 discharge summaries with 27 section labels. They average three runs for GPT models and five for other models. The full scorer allows fuzzy boundaries and case-insensitive section names.",
  stats: {
    "sd": {"name": "Micro-F1 standard deviation", "unit": "score"},
    "match": {"name": "Span match ratio", "unit": "score", "better": "higher"},
    "matchSd": {"name": "Span match ratio standard deviation", "unit": "score"},
    "exactF1": {"name": "Sequential ablations, Exact boundaries · F1", "unit": "score", "better": "higher"},
    "exactSd": {"name": "Sequential ablations, Exact boundaries · F1 standard deviation", "unit": "score"},
    "exactMatch": {"name": "Sequential ablations, Exact boundaries · span match ratio", "unit": "score", "better": "higher"},
    "exactMatchSd": {"name": "Sequential ablations, Exact boundaries · match ratio standard deviation", "unit": "score"},
    "strictF1": {"name": "Sequential ablations, Exact boundaries and section names · F1", "unit": "score", "better": "higher"},
    "strictSd": {"name": "Sequential ablations, Exact boundaries and section names · F1 standard deviation", "unit": "score"},
    "strictMatch": {"name": "Sequential ablations, Exact boundaries and section names · span match ratio", "unit": "score", "better": "higher"},
    "strictMatchSd": {"name": "Sequential ablations, Exact boundaries and section names · match ratio standard deviation", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-4", "score": 0.77, "setting": "Azure API 2023-03-15-preview, 4,096-token context", "trials": 3, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.003, "match": 0.91, "matchSd": 0.003, "exactF1": 0.77, "exactSd": 0.003, "exactMatch": 0.91, "exactMatchSd": 0.003, "strictF1": 0.77, "strictSd": 0.003, "strictMatch": 0.91, "strictMatchSd": 0.003}},
      {"model": "GPT-3.5 (ChatGPT, snapshot unspecified)", "score": 0.64, "setting": "Azure API 2023-03-15-preview, 4,096-token context", "trials": 3, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.005, "match": 0.82, "matchSd": 0.011, "exactF1": 0.64, "exactSd": 0.006, "exactMatch": 0.83, "exactMatchSd": 0.006, "strictF1": 0.63, "strictSd": 0.003, "strictMatch": 0.82, "strictMatchSd": 0.007}},
      {"model": "Llama2-13b-chat", "score": 0.39, "setting": "FastChat, 4,096-token context", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.014, "match": 0.59, "matchSd": 0.014, "exactF1": 0.13, "exactSd": 0.028, "exactMatch": 0.46, "exactMatchSd": 0.018, "strictF1": 0.02, "strictSd": 0.009, "strictMatch": 0.26, "strictMatchSd": 0.039}},
      {"model": "Vicuna-13b v1.5", "score": 0.42, "setting": "FastChat, 4,096-token context", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.03, "match": 0.7, "matchSd": 0.019, "exactF1": 0.33, "exactSd": 0.032, "exactMatch": 0.63, "exactMatchSd": 0.015, "strictF1": 0.27, "strictSd": 0.042, "strictMatch": 0.57, "strictMatchSd": 0.035}},
      {"model": "Llama2-70b-chat", "score": 0.46, "setting": "FastChat, 4,096-token context", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.012, "match": 0.69, "matchSd": 0.012, "exactF1": 0.03, "exactSd": 0.008, "exactMatch": 0.35, "exactMatchSd": 0.031, "strictF1": 0.02, "strictSd": 0.007, "strictMatch": 0.33, "strictMatchSd": 0.051}},
      {"model": "Tulu2-70b (DPO)", "score": 0.64, "setting": "FastChat, 4,096-token context", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T2", "metrics": {"sd": 0.008, "match": 0.79, "matchSd": 0.009, "exactF1": 0.39, "exactSd": 0.043, "exactMatch": 0.64, "exactMatchSd": 0.043, "strictF1": 0.38, "strictSd": 0.043, "strictMatch": 0.63, "strictMatchSd": 0.043}},
      {"model": "Llama o-25k", "score": 0.29, "setting": "Llama2-13b-base with LoRA on ORCA", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.007, "match": 0.6, "matchSd": 0.023}},
      {"model": "Llama o-50k", "score": 0.38, "setting": "Llama2-13b-base with LoRA on ORCA", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.025, "match": 0.61, "matchSd": 0.029}},
      {"model": "Llama o-100k", "score": 0.36, "setting": "Llama2-13b-base with LoRA on ORCA", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.03, "match": 0.61, "matchSd": 0.023}},
      {"model": "Llama o-250k", "score": 0.38, "setting": "Llama2-13b-base with LoRA on ORCA", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.02, "match": 0.64, "matchSd": 0.019}},
      {"model": "Llama o-500k", "score": 0.37, "setting": "Llama2-13b-base with LoRA on ORCA", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.009, "match": 0.63, "matchSd": 0.007}},
      {"model": "Llama o-25k, p-25", "score": 0.31, "setting": "Llama2-13b-base with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.034, "match": 0.61, "matchSd": 0.019}},
      {"model": "Llama o-25k, p-50", "score": 0.36, "setting": "Llama2-13b-base with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.041, "match": 0.62, "matchSd": 0.026}},
      {"model": "Llama o-25k, p-100", "score": 0.35, "setting": "Llama2-13b-base with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.028, "match": 0.65, "matchSd": 0.01}},
      {"model": "Llama o-25k, p-250", "score": 0.32, "setting": "Llama2-13b-base with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.023, "match": 0.63, "matchSd": 0.015}},
      {"model": "Llama o-25k, p-500", "score": 0.3, "setting": "Llama2-13b-base with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.018, "match": 0.63, "matchSd": 0.013}},
      {"model": "Vicuna p-500", "score": 0.26, "setting": "Vicuna-13b with LoRA on progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.015, "match": 0.65, "matchSd": 0.018}},
      {"model": "Vicuna o-25k, p-500", "score": 0.33, "setting": "Vicuna-13b with LoRA on ORCA and progress", "trials": 5, "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11319784/#ooae075-T3", "metrics": {"sd": 0.015, "match": 0.68, "matchSd": 0.006}},
    ];
    return checked(rows, 18);
  },
};
export default board;
