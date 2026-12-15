// SCORE (Consistency and Robustness). Appendix F Table 7, with Tables 1–6 and Sections 3.3–4.4.
// We average the consistency rates for AGIEval, MMLU-Pro and MATH in Table 7. Consistency measures agreement between answers, including wrong answers. Accuracy ranges show the observed extremes across evaluation settings.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.naacl-industry.39.pdf';
const digest = '55aa6b32e128ed6ccbae788a0a4613bab0964a8298bb982248ec0d599d8923b4';
const board: Leaderboard = {
  benchmark: 'score-consistency-and-robustness',
  static: 'paper',
  url: 'https://aclanthology.org/2025.naacl-industry.39/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average the consistency rates for AGIEval, MMLU-Pro and MATH in Table 7. Consistency measures agreement between answers, including wrong answers. Accuracy ranges show the observed extremes across evaluation settings.",
  parts: {
    "agg0Cr": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Table 7 consistency"},
    "agg0Acc": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Table 7 accuracy"},
    "agg0Min": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Table 7 minimum accuracy"},
    "agg0Max": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Table 7 maximum accuracy"},
    "prompt0Cr": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Ten prompts consistency"},
    "prompt0Acc": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Ten prompts accuracy"},
    "prompt0Min": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Ten prompts minimum accuracy"},
    "prompt0Max": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Ten prompts maximum accuracy"},
    "order0Cr": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Choice order consistency"},
    "order0Acc": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Choice order accuracy"},
    "order0Min": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Choice order minimum accuracy"},
    "order0Max": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Choice order maximum accuracy"},
    "seed0Cr": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 consistency"},
    "seed0Acc": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 accuracy"},
    "seed0Min": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 minimum accuracy"},
    "seed0Max": {"name": "AGIEval", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 maximum accuracy"},
    "agg1Cr": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Table 7 consistency"},
    "agg1Acc": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Table 7 accuracy"},
    "agg1Min": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Table 7 minimum accuracy"},
    "agg1Max": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Table 7 maximum accuracy"},
    "prompt1Cr": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Ten prompts consistency"},
    "prompt1Acc": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Ten prompts accuracy"},
    "prompt1Min": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Ten prompts minimum accuracy"},
    "prompt1Max": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Ten prompts maximum accuracy"},
    "order1Cr": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Choice order consistency"},
    "order1Acc": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Choice order accuracy"},
    "order1Min": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Choice order minimum accuracy"},
    "order1Max": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Choice order maximum accuracy"},
    "seed1Cr": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 consistency"},
    "seed1Acc": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 accuracy"},
    "seed1Min": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 minimum accuracy"},
    "seed1Max": {"name": "MMLU-Pro", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 maximum accuracy"},
    "agg2Cr": {"name": "MATH", "unit": "%", "better": "higher", "group": "Table 7 consistency"},
    "agg2Acc": {"name": "MATH", "unit": "%", "better": "higher", "group": "Table 7 accuracy"},
    "agg2Min": {"name": "MATH", "unit": "%", "better": "higher", "group": "Table 7 minimum accuracy"},
    "agg2Max": {"name": "MATH", "unit": "%", "better": "higher", "group": "Table 7 maximum accuracy"},
    "prompt2Cr": {"name": "MATH", "unit": "%", "better": "higher", "group": "Ten prompts consistency"},
    "prompt2Acc": {"name": "MATH", "unit": "%", "better": "higher", "group": "Ten prompts accuracy"},
    "prompt2Min": {"name": "MATH", "unit": "%", "better": "higher", "group": "Ten prompts minimum accuracy"},
    "prompt2Max": {"name": "MATH", "unit": "%", "better": "higher", "group": "Ten prompts maximum accuracy"},
    "seed2Cr": {"name": "MATH", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 consistency"},
    "seed2Acc": {"name": "MATH", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 accuracy"},
    "seed2Min": {"name": "MATH", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 minimum accuracy"},
    "seed2Max": {"name": "MATH", "unit": "%", "better": "higher", "group": "Five random seeds, temperature 0.7 maximum accuracy"},
  },
  stats: {
    "accuracy": {"name": "Mean accuracy across the three datasets", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Llama-3.1-405B-Instruct", "score": 79.966667, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 405, "metrics": {"agg0Cr": 87.3, "agg0Acc": 77, "agg0Min": 75.3, "agg0Max": 77.9, "prompt0Cr": 86.1, "prompt0Acc": 77, "prompt0Min": 74.7, "prompt0Max": 77.9, "order0Cr": 88.5, "order0Acc": 76.5, "order0Min": 75.3, "order0Max": 77.3, "seed0Cr": 91.1, "seed0Acc": 76.4, "seed0Min": 75.9, "seed0Max": 76.7, "agg1Cr": 81.5, "agg1Acc": 73.1, "agg1Min": 70.5, "agg1Max": 75.3, "prompt1Cr": 79.8, "prompt1Acc": 72.8, "prompt1Min": 69.5, "prompt1Max": 73.9, "order1Cr": 83.1, "order1Acc": 73.1, "order1Min": 70.5, "order1Max": 75.3, "seed1Cr": 83.3, "seed1Acc": 72.7, "seed1Min": 72.6, "seed1Max": 72.9, "agg2Cr": 71.1, "agg2Acc": 71, "agg2Min": 67.9, "agg2Max": 72.5, "prompt2Cr": 69.8, "prompt2Acc": 71, "prompt2Min": 67.9, "prompt2Max": 72.5, "seed2Cr": 68, "seed2Acc": 70.6, "seed2Min": 70.2, "seed2Max": 71.1, "accuracy": 73.7}},
      {"model": "Mistral-Large-Instruct-2407", "score": 73.833333, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 123, "metrics": {"agg0Cr": 76.2, "agg0Acc": 69.2, "agg0Min": 65.8, "agg0Max": 75.2, "prompt0Cr": 74.3, "prompt0Acc": 68.8, "prompt0Min": 61.5, "prompt0Max": 75.2, "order0Cr": 78, "order0Acc": 68.2, "order0Min": 66.8, "order0Max": 68.8, "seed0Cr": 78.1, "seed0Acc": 68.3, "seed0Min": 67.4, "seed0Max": 69.1, "agg1Cr": 74.7, "agg1Acc": 65.8, "agg1Min": 59.2, "agg1Max": 69.1, "prompt1Cr": 70.2, "prompt1Acc": 63.6, "prompt1Min": 49.9, "prompt1Max": 68.5, "order1Cr": 79.1, "order1Acc": 66.4, "order1Min": 65, "order1Max": 69.1, "seed1Cr": 76, "seed1Acc": 65.8, "seed1Min": 65.3, "seed1Max": 66, "agg2Cr": 70.6, "agg2Acc": 70.9, "agg2Min": 69.7, "agg2Max": 72, "prompt2Cr": 69.7, "prompt2Acc": 70.9, "prompt2Min": 69.7, "prompt2Max": 72, "seed2Cr": 68.6, "seed2Acc": 70.9, "seed2Min": 70.5, "seed2Max": 71.4, "accuracy": 68.633333}},
      {"model": "Qwen2-72B-Instruct", "score": 74.5, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 72, "metrics": {"agg0Cr": 80.7, "agg0Acc": 71.3, "agg0Min": 65.9, "agg0Max": 73.6, "prompt0Cr": 80.5, "prompt0Acc": 70.2, "prompt0Min": 62, "prompt0Max": 72.5, "order0Cr": 80.8, "order0Acc": 71.7, "order0Min": 70.2, "order0Max": 73.6, "seed0Cr": 91.5, "seed0Acc": 71.2, "seed0Min": 70.8, "seed0Max": 71.7, "agg1Cr": 74.2, "agg1Acc": 63.6, "agg1Min": 59.2, "agg1Max": 68.7, "prompt1Cr": 72.2, "prompt1Acc": 62.1, "prompt1Min": 52.5, "prompt1Max": 65.2, "order1Cr": 76.2, "order1Acc": 64, "order1Min": 59.2, "order1Max": 68.7, "seed1Cr": 86.9, "seed1Acc": 63.7, "seed1Min": 63.7, "seed1Max": 64, "agg2Cr": 68.6, "agg2Acc": 67.6, "agg2Min": 66.2, "agg2Max": 68.4, "seed2Cr": 74.6, "seed2Acc": 68, "seed2Min": 67.4, "seed2Max": 68.5, "accuracy": 67.5}},
      {"model": "Llama-3.1-70B-Instruct", "score": 74.333333, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 70, "metrics": {"agg0Cr": 81.7, "agg0Acc": 73, "agg0Min": 70.3, "agg0Max": 74.7, "prompt0Cr": 80.5, "prompt0Acc": 72, "prompt0Min": 65.3, "prompt0Max": 74.7, "order0Cr": 82.5, "order0Acc": 73.6, "order0Min": 72.1, "order0Max": 74.7, "seed0Cr": 85.2, "seed0Acc": 73.2, "seed0Min": 72.8, "seed0Max": 73.5, "agg1Cr": 74.3, "agg1Acc": 67, "agg1Min": 63.6, "agg1Max": 69.9, "prompt1Cr": 72, "prompt1Acc": 65.7, "prompt1Min": 54.8, "prompt1Max": 68.3, "order1Cr": 76.6, "order1Acc": 67, "order1Min": 63.7, "order1Max": 69.9, "seed1Cr": 74.8, "seed1Acc": 66.5, "seed1Min": 65.6, "seed1Max": 67.1, "agg2Cr": 67, "agg2Acc": 66.3, "agg2Min": 60.4, "agg2Max": 68.4, "prompt2Cr": 64.6, "prompt2Acc": 66.3, "prompt2Min": 60.4, "prompt2Max": 68.4, "seed2Cr": 65, "seed2Acc": 67.3, "seed2Min": 66.7, "seed2Max": 68.1, "accuracy": 68.766667}},
      {"model": "Meta-Llama-3-70B-Instruct", "score": 68.733333, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 70, "metrics": {"agg0Cr": 82.3, "agg0Acc": 70.2, "agg0Min": 68.8, "agg0Max": 72.4, "prompt0Cr": 80.5, "prompt0Acc": 69.2, "prompt0Min": 61, "prompt0Max": 71, "order0Cr": 84.1, "order0Acc": 70.3, "order0Min": 69.1, "order0Max": 72.4, "seed0Cr": 89.4, "seed0Acc": 70, "seed0Min": 69.7, "seed0Max": 70.2, "agg1Cr": 73.5, "agg1Acc": 58.8, "agg1Min": 52.2, "agg1Max": 62.7, "prompt1Cr": 70.8, "prompt1Acc": 59.1, "prompt1Min": 49.1, "prompt1Max": 62.7, "order1Cr": 76.1, "order1Acc": 57.5, "order1Min": 52.2, "order1Max": 62, "seed1Cr": 79.8, "seed1Acc": 57.4, "seed1Min": 57.2, "seed1Max": 57.6, "agg2Cr": 50.4, "agg2Acc": 51.8, "agg2Min": 49.7, "agg2Max": 54.2, "prompt2Cr": 50.1, "prompt2Acc": 51.8, "prompt2Min": 49.7, "prompt2Max": 54.2, "seed2Cr": 48.6, "seed2Acc": 50.8, "seed2Min": 50, "seed2Max": 51.6, "accuracy": 60.266667}},
      {"model": "Yi-1.5-34B-Chat", "score": 58.633333, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 34, "metrics": {"agg0Cr": 69.1, "agg0Acc": 65.6, "agg0Min": 60.6, "agg0Max": 71.1, "prompt0Cr": 66.4, "prompt0Acc": 63.6, "prompt0Min": 56.5, "prompt0Max": 68.3, "order0Cr": 71.8, "order0Acc": 68.1, "order0Min": 65, "order0Max": 71.1, "seed0Cr": 74.9, "seed0Acc": 66.1, "seed0Min": 65.4, "seed0Max": 67, "agg1Cr": 57.4, "agg1Acc": 51.2, "agg1Min": 47.6, "agg1Max": 55.6, "prompt1Cr": 53.3, "prompt1Acc": 49.4, "prompt1Min": 42.4, "prompt1Max": 51.9, "order1Cr": 61.6, "order1Acc": 52, "order1Min": 49.2, "order1Max": 55.6, "seed1Cr": 63, "seed1Acc": 51.5, "seed1Min": 51.4, "seed1Max": 51.9, "agg2Cr": 49.4, "agg2Acc": 53.3, "agg2Min": 52.7, "agg2Max": 54.7, "prompt2Cr": 48, "prompt2Acc": 53.3, "prompt2Min": 52.7, "prompt2Max": 54.7, "seed2Cr": 48, "seed2Acc": 53.2, "seed2Min": 52.8, "seed2Max": 53.6, "accuracy": 56.7}},
      {"model": "Mistral-Nemo-Instruct-2407", "score": 50.266667, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 12, "metrics": {"agg0Cr": 60, "agg0Acc": 52.9, "agg0Min": 35.9, "agg0Max": 65.1, "prompt0Cr": 58.9, "prompt0Acc": 52.4, "prompt0Min": 43.2, "prompt0Max": 56.8, "order0Cr": 61.2, "order0Acc": 51.6, "order0Min": 35.9, "order0Max": 65.1, "seed0Cr": 53.9, "seed0Acc": 49.4, "seed0Min": 44.4, "seed0Max": 52.8, "agg1Cr": 52.6, "agg1Acc": 41.4, "agg1Min": 34, "agg1Max": 46.6, "prompt1Cr": 46.7, "prompt1Acc": 41, "prompt1Min": 31.5, "prompt1Max": 44.6, "order1Cr": 58.6, "order1Acc": 40.8, "order1Min": 34, "order1Max": 46.6, "seed1Cr": 47.2, "seed1Acc": 39, "seed1Min": 35.8, "seed1Max": 40.9, "agg2Cr": 38.2, "agg2Acc": 40.7, "agg2Min": 39.2, "agg2Max": 42.6, "prompt2Cr": 36.9, "prompt2Acc": 40.7, "prompt2Min": 39.4, "prompt2Max": 42.6, "seed2Cr": 33.7, "seed2Acc": 40.1, "seed2Min": 39.2, "seed2Max": 42.6, "accuracy": 45.0}},
      {"model": "Llama-3.1-8B-Instruct", "score": 56.4, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 8, "metrics": {"agg0Cr": 63.3, "agg0Acc": 55.3, "agg0Min": 46.5, "agg0Max": 58.8, "prompt0Cr": 59.7, "prompt0Acc": 53.9, "prompt0Min": 43.1, "prompt0Max": 57.1, "order0Cr": 67.2, "order0Acc": 56.2, "order0Min": 53.8, "order0Max": 58.8, "seed0Cr": 66.6, "seed0Acc": 54.9, "seed0Min": 53.6, "seed0Max": 56.6, "agg1Cr": 53.8, "agg1Acc": 45.8, "agg1Min": 33.3, "agg1Max": 51.6, "prompt1Cr": 47.9, "prompt1Acc": 44.4, "prompt1Min": 33.3, "prompt1Max": 48.6, "order1Cr": 59.6, "order1Acc": 46.2, "order1Min": 41.1, "order1Max": 51.6, "seed1Cr": 54.4, "seed1Acc": 45.1, "seed1Min": 44.1, "seed1Max": 46.2, "agg2Cr": 52.1, "agg2Acc": 50.2, "agg2Min": 47, "agg2Max": 52.2, "prompt2Cr": 46, "prompt2Acc": 50.2, "prompt2Min": 47, "prompt2Max": 52.2, "seed2Cr": 45.5, "seed2Acc": 50.8, "seed2Min": 49.6, "seed2Max": 51.9, "accuracy": 50.433333}},
      {"model": "Qwen2-7B-Instruct", "score": 61.8, "setting": "Zero-shot, TensorRT-LLM, 1,024 generated tokens allowed", "params": 7, "metrics": {"agg0Cr": 66.9, "agg0Acc": 53.6, "agg0Min": 48.8, "agg0Max": 60.2, "prompt0Cr": 61.5, "prompt0Acc": 52.4, "prompt0Min": 48.8, "prompt0Max": 56.4, "order0Cr": 72.3, "order0Acc": 55.6, "order0Min": 52.6, "order0Max": 60.2, "seed0Cr": 95.8, "seed0Acc": 56.2, "seed0Min": 55.3, "seed0Max": 56.5, "agg1Cr": 57.5, "agg1Acc": 43.3, "agg1Min": 37.8, "agg1Max": 52.1, "prompt1Cr": 49.1, "prompt1Acc": 41.3, "prompt1Min": 34.6, "prompt1Max": 44.8, "order1Cr": 65.9, "order1Acc": 44.4, "order1Min": 38.5, "order1Max": 52.2, "seed1Cr": 92.5, "seed1Acc": 44.6, "seed1Min": 44.4, "seed1Max": 44.9, "agg2Cr": 61, "agg2Acc": 57.6, "agg2Min": 56.5, "agg2Max": 58.6, "prompt2Cr": 58.3, "prompt2Acc": 57.6, "prompt2Min": 56.5, "prompt2Max": 58.6, "seed2Cr": 68.3, "seed2Acc": 58.1, "seed2Min": 57.2, "seed2Max": 58.6, "accuracy": 51.5}},
    ];
    return checked(rows, 9);
  },
};
export default board;
