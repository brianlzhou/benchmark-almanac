import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Tables 1 and 2 report the share of all tasks with a correct, significantly faster answer. Memory efficiency uses the same denominator. The conditional rates include only correct solutions.
const digest = 'ffc5d84d2dee0105081558437d277b0ffc05ba95dfe635a621ac3ca646c76d6e';
const rows: LeaderboardRow[] = [
  {"model": "Qwen2.5-Coder-7B", "score": 6.6, "metrics": {"correct": 61.4, "memory": 11.0, "timeConditional": 10.7, "memoryConditional": 17.9}, "setting": "Direct"},
  {"model": "Qwen2.5-Coder-14B", "score": 8.9, "metrics": {"correct": 69.9, "memory": 13.5, "timeConditional": 12.7, "memoryConditional": 19.3}, "setting": "Direct"},
  {"model": "Qwen2.5-Coder-32B", "score": 8.6, "metrics": {"correct": 68.7, "memory": 13.0, "timeConditional": 12.5, "memoryConditional": 18.9}, "setting": "Direct"},
  {"model": "Qwen3-8B", "score": 6.8, "metrics": {"correct": 57.8, "memory": 10.9, "timeConditional": 11.8, "memoryConditional": 18.9}, "setting": "Direct"},
  {"model": "Qwen3-14B", "score": 7.7, "metrics": {"correct": 66.9, "memory": 12.8, "timeConditional": 11.5, "memoryConditional": 19.1}, "setting": "Direct"},
  {"model": "Qwen3-32B", "score": 8.8, "metrics": {"correct": 70.3, "memory": 15.0, "timeConditional": 12.5, "memoryConditional": 21.3}, "setting": "Direct"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 15.4, "metrics": {"correct": 75.5, "memory": 16.2, "timeConditional": 20.4, "memoryConditional": 21.5}, "setting": "Direct"},
  {"model": "GPT-4o-mini", "score": 9.5, "metrics": {"correct": 68.5, "memory": 14.0, "timeConditional": 13.9, "memoryConditional": 20.4}, "setting": "Direct"},
  {"model": "GPT-5.2", "score": 15.3, "metrics": {"correct": 75.9, "memory": 16.5, "timeConditional": 20.2, "memoryConditional": 21.7}, "setting": "Direct"},
  {"model": "Gemma-3-12B", "score": 7.0, "metrics": {"correct": 53.2, "memory": 9.7, "timeConditional": 13.2, "memoryConditional": 18.2}, "setting": "Direct"},
  {"model": "Gemini-2-Flash", "score": 9.5, "metrics": {"correct": 74.7, "memory": 13.9, "timeConditional": 12.7, "memoryConditional": 18.6}, "setting": "Direct"},
  {"model": "Gemini-3-Flash", "score": 15.5, "metrics": {"correct": 76.6, "memory": 16.6, "timeConditional": 20.2, "memoryConditional": 21.7}, "setting": "Direct"},
  {"model": "CodeLlama-34B", "score": 5.7, "metrics": {"correct": 46.9, "memory": 8.4, "timeConditional": 12.2, "memoryConditional": 17.9}, "setting": "Direct"},
  {"model": "Llama-4-Scout-17B-16E", "score": 11.8, "metrics": {"correct": 65.1, "memory": 12.7, "timeConditional": 18.1, "memoryConditional": 19.5}, "setting": "Direct"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 13.9, "metrics": {"correct": 75.3, "memory": 15.9, "timeConditional": 18.5, "memoryConditional": 21.1}, "setting": "Direct"},
  {"model": "DeepSeek-Coder-33B", "score": 7.1, "metrics": {"correct": 59.4, "memory": 10.8, "timeConditional": 12.0, "memoryConditional": 18.2}, "setting": "Direct"},
  {"model": "Phi-4", "score": 8.0, "metrics": {"correct": 60.9, "memory": 11.6, "timeConditional": 13.1, "memoryConditional": 19.0}, "setting": "Direct"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 12.0, "metrics": {"memory": 14.3, "timeConditional": 16.1, "memoryConditional": 19.2}, "setting": "Multi-Prompt"},
  {"model": "Gemini-3-Flash", "score": 15.7, "metrics": {"memory": 16.1, "timeConditional": 20.7, "memoryConditional": 21.3}, "setting": "Multi-Prompt"},
  {"model": "Llama-4-Scout-17B-16E", "score": 11.0, "metrics": {"memory": 11.9, "timeConditional": 19.3, "memoryConditional": 20.9}, "setting": "Multi-Prompt"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 14.5, "metrics": {"memory": 16.1, "timeConditional": 19.8, "memoryConditional": 22.0}, "setting": "Multi-Prompt"},
  {"model": "GPT-5.2", "score": 13.7, "metrics": {"memory": 17.1, "timeConditional": 18.5, "memoryConditional": 23.1}, "setting": "Multi-Prompt"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 13.4, "metrics": {"memory": 14.8, "timeConditional": 19.5, "memoryConditional": 21.6}, "setting": "CoT"},
  {"model": "Gemini-3-Flash", "score": 7.1, "metrics": {"memory": 6.7, "timeConditional": 19.1, "memoryConditional": 18.1}, "setting": "CoT"},
  {"model": "Llama-4-Scout-17B-16E", "score": 7.3, "metrics": {"memory": 7.4, "timeConditional": 19.1, "memoryConditional": 19.4}, "setting": "CoT"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 12.4, "metrics": {"memory": 14.4, "timeConditional": 17.8, "memoryConditional": 20.6}, "setting": "CoT"},
  {"model": "GPT-5.2", "score": 8.7, "metrics": {"memory": 9.0, "timeConditional": 20.2, "memoryConditional": 20.9}, "setting": "CoT"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 22.5, "metrics": {"memory": 23.4, "timeConditional": 31.3, "memoryConditional": 32.5}, "harness": "Self-Refine"},
  {"model": "Gemini-3-Flash", "score": 37.9, "metrics": {"memory": 38.1, "timeConditional": 47.8, "memoryConditional": 48.0}, "harness": "Self-Refine"},
  {"model": "Llama-4-Scout-17B-16E", "score": 13.7, "metrics": {"memory": 15.0, "timeConditional": 25.6, "memoryConditional": 28.0}, "harness": "Self-Refine"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 23.5, "metrics": {"memory": 24.7, "timeConditional": 33.3, "memoryConditional": 35.0}, "harness": "Self-Refine"},
  {"model": "GPT-5.2", "score": 29.7, "metrics": {"memory": 30.6, "timeConditional": 40.5, "memoryConditional": 41.7}, "harness": "Self-Refine"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 24.8, "metrics": {"memory": 26.3, "timeConditional": 32.5, "memoryConditional": 34.5}, "harness": "Effi-Learner"},
  {"model": "Gemini-3-Flash", "score": 33.0, "metrics": {"memory": 31.4, "timeConditional": 48.5, "memoryConditional": 46.1}, "harness": "Effi-Learner"},
  {"model": "Llama-4-Scout-17B-16E", "score": 14.0, "metrics": {"memory": 15.1, "timeConditional": 24.2, "memoryConditional": 26.1}, "harness": "Effi-Learner"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 25.2, "metrics": {"memory": 26.1, "timeConditional": 33.7, "memoryConditional": 34.9}, "harness": "Effi-Learner"},
  {"model": "GPT-5.2", "score": 29.7, "metrics": {"memory": 30.5, "timeConditional": 39.2, "memoryConditional": 40.3}, "harness": "Effi-Learner"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 22.4, "metrics": {"memory": 24.5, "timeConditional": 25.1, "memoryConditional": 27.4}, "harness": "SkillPro"},
  {"model": "Gemini-3-Flash", "score": 34.1, "metrics": {"memory": 32.2, "timeConditional": 39.6, "memoryConditional": 37.4}, "harness": "SkillPro"},
  {"model": "Llama-4-Scout-17B-16E", "score": 17.8, "metrics": {"memory": 18.9, "timeConditional": 22.4, "memoryConditional": 23.7}, "harness": "SkillPro"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 22.8, "metrics": {"memory": 24.0, "timeConditional": 25.5, "memoryConditional": 26.8}, "harness": "SkillPro"},
  {"model": "GPT-5.2", "score": 26.2, "metrics": {"memory": 27.0, "timeConditional": 28.2, "memoryConditional": 29.0}, "harness": "SkillPro"},
  {"model": "Qwen3-Coder-480B-A35B", "score": 32.8, "metrics": {"memory": 31.8, "timeConditional": 43.4, "memoryConditional": 42.1}, "harness": "DOVE-API"},
  {"model": "Gemini-3-Flash", "score": 40.4, "metrics": {"memory": 37.8, "timeConditional": 52.7, "memoryConditional": 49.3}, "harness": "DOVE-API"},
  {"model": "Llama-4-Scout-17B-16E", "score": 16.6, "metrics": {"memory": 20.9, "timeConditional": 25.5, "memoryConditional": 32.0}, "harness": "DOVE-API"},
  {"model": "DeepSeek-Chat-V3-0324", "score": 28.5, "metrics": {"memory": 29.8, "timeConditional": 37.8, "memoryConditional": 39.5}, "harness": "DOVE-API"},
  {"model": "GPT-5.2", "score": 31.1, "metrics": {"memory": 30.9, "timeConditional": 41.1, "memoryConditional": 40.8}, "harness": "DOVE-API"},
];

const board: Leaderboard = {
  "benchmark": "effiapi",
  "url": "https://arxiv.org/pdf/2612.19722",
  "feed": "https://arxiv.org/pdf/2612.19722",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Tables 1 and 2 report the share of all tasks with a correct, significantly faster answer. Memory efficiency uses the same denominator. The conditional rates include only correct solutions.",
  "harnesses": "system",
  "stats": {
    "correct": {
      "name": "Functional correctness",
      "unit": "%",
      "better": "higher"
    },
    "memory": {
      "name": "Correct with lower peak memory",
      "unit": "%",
      "better": "higher"
    },
    "timeConditional": {
      "name": "Faster among correct solutions",
      "unit": "%",
      "better": "higher"
    },
    "memoryConditional": {
      "name": "Lower memory among correct solutions",
      "unit": "%",
      "better": "higher"
    }
  },
  "aliases": {
    "DeepSeek-Chat-V3-0324": "deepseek-v3-mar-2025",
    "Llama-4-Scout-17B-16E": "llama-4-scout"
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
