// C²RBench. Figures 7, 8 and 9.
// The score is the reported overall accuracy for models that attempted the complete benchmark.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.findings-acl.1083.pdf';
const digest = '429c0fe9c54a49efc2e6e73c617b2e82e92dba662906fa583f201273f6fdd79f';
const board: Leaderboard = {
  benchmark: 'c2rbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.1083/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the reported overall accuracy for models that attempted the complete benchmark.",
  parts: {
    "multi": {"name": "Multimodal", "unit": "%", "better": "higher", "group": "Subset"},
    "logic": {"name": "Logical", "unit": "%", "better": "higher", "group": "Subset"},
    "graph": {"name": "Graph analysis", "unit": "%", "better": "higher", "group": "Subset"},
    "math": {"name": "Math", "unit": "%", "better": "higher", "group": "Subset"},
    "science": {"name": "Science", "unit": "%", "better": "higher", "group": "Subset"},
    "file": {"name": "File processing", "unit": "%", "better": "higher", "group": "Subset"},
    "general": {"name": "General knowledge", "unit": "%", "better": "higher", "group": "Subset"},
    "level1": {"name": "Level 1", "unit": "%", "better": "higher", "group": "Difficulty"},
    "level2": {"name": "Level 2", "unit": "%", "better": "higher", "group": "Difficulty"},
    "level3": {"name": "Level 3", "unit": "%", "better": "higher", "group": "Difficulty"},
    "multi1": {"name": "Level 1", "unit": "%", "better": "higher", "group": "Multimodal difficulty"},
    "multi2": {"name": "Level 2", "unit": "%", "better": "higher", "group": "Multimodal difficulty"},
    "multi3": {"name": "Level 3", "unit": "%", "better": "higher", "group": "Multimodal difficulty"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Doubao-1.5-thinking-pro-250415", "score": 65.74, "metrics": {"multi": 32.08, "logic": 83.02, "graph": 47.86, "math": 89.24, "science": 69.62, "file": 70, "general": 45.54, "level1": 70, "level2": 67.88, "level3": 56.11, "multi1": 28.57, "multi2": 27.14, "multi3": 42.55}},
      {"model": "Doubao-1.5-vision-pro-32k", "score": 54.82, "metrics": {"multi": 34.59, "logic": 67.92, "graph": 46.15, "math": 58.86, "science": 54.43, "file": 60.71, "general": 41.07, "level1": 64.85, "level2": 56.26, "level3": 37.66, "multi1": 23.81, "multi2": 34.29, "multi3": 44.68}},
      {"model": "GPT-4.1", "score": 52.11, "metrics": {"multi": 23.9, "logic": 58.49, "graph": 47.86, "math": 45.57, "science": 39.87, "file": 78.57, "general": 53.57, "level1": 62.73, "level2": 54.3, "level3": 34.35, "multi1": 28.57, "multi2": 17.14, "multi3": 29.79}},
      {"model": "GPT-4.5-Preview", "score": 48.52, "metrics": {"multi": 23.9, "logic": 57.86, "graph": 44.44, "math": 44.94, "science": 40.51, "file": 60.71, "general": 49.11, "level1": 56.36, "level2": 51.43, "level3": 32.82, "multi1": 30.95, "multi2": 17.14, "multi3": 27.66}},
      {"model": "Doubao-vision-pro-32k", "score": 47.5, "metrics": {"multi": 27.04, "logic": 65.41, "graph": 33.04, "math": 39.24, "science": 41.77, "file": 60.71, "general": 32.48, "level1": 59.39, "level2": 47.01, "level3": 32.22, "multi1": 21.43, "multi2": 24.29, "multi3": 36.17}},
      {"model": "GPT-4o", "score": 45, "metrics": {"multi": 25.16, "logic": 50.94, "graph": 43.59, "math": 27.22, "science": 34.18, "file": 69.29, "general": 52.68, "level1": 54.85, "level2": 47.19, "level3": 26.36, "multi1": 26.19, "multi2": 22.86, "multi3": 27.66}},
      {"model": "Gemini 1.5 Pro", "score": 44.02, "metrics": {"multi": 23.27, "logic": 50.31, "graph": 27.35, "math": 40.51, "science": 32.91, "file": 65.71, "general": 49.11, "level1": 56.67, "level2": 45.19, "level3": 23.85, "multi1": 21.43, "multi2": 21.43, "multi3": 27.66}},
      {"model": "hunyuan-turbo-vision", "score": 43.48, "metrics": {"multi": 29.56, "logic": 59.75, "graph": 29.91, "math": 32.28, "science": 35.44, "file": 53.57, "general": 45.54, "level1": 54.85, "level2": 43.92, "level3": 26.78, "multi1": 30.95, "multi2": 31.43, "multi3": 25.53}},
      {"model": "Kimi-thinking-preview", "score": 42.6, "metrics": {"multi": 6.92, "logic": 69.81, "graph": 39.32, "math": 26.58, "science": 31.65, "file": 61.43, "general": 43.75, "level1": 53.64, "level2": 46.82, "level3": 23.01, "multi1": 7.14, "multi2": 7.14, "multi3": 6.38}},
      {"model": "Qwen-VL-max", "score": 38.21, "metrics": {"multi": 18.24, "logic": 44.65, "graph": 34.19, "math": 27.22, "science": 33.54, "file": 58.57, "general": 39.29, "level1": 47.88, "level2": 40.47, "level3": 19.67, "multi1": 19.05, "multi2": 18.57, "multi3": 17.02}},
      {"model": "Qwen2-VL-72B-Instruct", "score": 37.59, "metrics": {"multi": 22.64, "logic": 43.4, "graph": 29.06, "math": 20.25, "science": 37.34, "file": 55, "general": 39.29, "level1": 49.09, "level2": 37.21, "level3": 22.59, "multi1": 26.19, "multi2": 15.71, "multi3": 29.79}},
      {"model": "Moonshot-v1-32k-vision-preview", "score": 37.04, "metrics": {"multi": 24.53, "logic": 35.85, "graph": 38.46, "math": 20.25, "science": 28.48, "file": 58.57, "general": 36.61, "level1": 49.7, "level2": 37.48, "level3": 20.23, "multi1": 26.19, "multi2": 21.43, "multi3": 27.66}},
      {"model": "llava-onevision-qwen2-72b-ov-hf", "score": 33.75, "metrics": {"multi": 25.79, "logic": 39.62, "graph": 16.24, "math": 19.62, "science": 29.75, "file": 43.57, "general": 34.82, "level1": 45.76, "level2": 31.94, "level3": 21.34, "multi1": 26.19, "multi2": 18.57, "multi3": 36.17}},
      {"model": "GPT-4o-mini", "score": 32.68, "metrics": {"multi": 22.01, "logic": 35.22, "graph": 24.79, "math": 15.19, "science": 22.15, "file": 62.14, "general": 30.36, "level1": 43.33, "level2": 33.39, "level3": 16.32, "multi1": 23.81, "multi2": 25.71, "multi3": 14.89}},
      {"model": "GLM-4-Long", "score": 32.32, "metrics": {"multi": 11.95, "logic": 45.28, "graph": 19.66, "math": 17.09, "science": 27.85, "file": 51.43, "general": 34.82, "level1": 42.12, "level2": 33.39, "level3": 16.32, "multi1": 11.9, "multi2": 12.86, "multi3": 10.64}},
      {"model": "Gemini 1.5 Flash", "score": 32.23, "metrics": {"multi": 25.79, "logic": 37.11, "graph": 18.8, "math": 14.56, "science": 25.32, "file": 51.43, "general": 38.39, "level1": 39.7, "level2": 33.76, "level3": 18.41, "multi1": 28.57, "multi2": 24.29, "multi3": 25.53}},
      {"model": "Llama-3.2-90B-Vision-Instruct", "score": 32.05, "metrics": {"multi": 15.09, "logic": 41.51, "graph": 18.8, "math": 15.19, "science": 22.78, "file": 55.71, "general": 32.14, "level1": 43.03, "level2": 32.67, "level3": 15.48, "multi1": 21.43, "multi2": 14.29, "multi3": 10.64}},
      {"model": "GLM-4V-Plus", "score": 31.79, "metrics": {"multi": 21.38, "logic": 35.22, "graph": 23.93, "math": 18.99, "science": 30.38, "file": 45, "general": 30.36, "level1": 39.09, "level2": 33.94, "level3": 16.74, "multi1": 14.29, "multi2": 25.71, "multi3": 21.28}},
      {"model": "Yi-Vision-V2", "score": 28.21, "metrics": {"multi": 23.9, "logic": 35.85, "graph": 21.37, "math": 17.09, "science": 18.99, "file": 30.71, "general": 31.25, "level1": 35.45, "level2": 29.58, "level3": 15.06, "multi1": 30.95, "multi2": 20, "multi3": 23.4}},
      {"model": "Pixtral-12B", "score": 26.34, "metrics": {"multi": 13.21, "logic": 23.9, "graph": 13.68, "math": 17.09, "science": 17.09, "file": 47.14, "general": 28.57, "level1": 34.55, "level2": 26.5, "level3": 14.64, "multi1": 23.81, "multi2": 32.86, "multi3": 17.02}},
      {"model": "Qwen2-VL-7B-Instruct", "score": 29.11, "metrics": {"multi": 25.79, "logic": 28.3, "graph": 19.66, "math": 17.09, "science": 29.75, "file": 25, "general": 37.5, "level1": 38.79, "level2": 26.5, "level3": 21.76, "multi1": 16.67, "multi2": 11.43, "multi3": 20}},
      {"model": "Llama-3.2-11B-Vision-Instruct", "score": 23.13, "metrics": {"multi": 25.16, "logic": 21.38, "graph": 13.68, "math": 14.56, "science": 14.56, "file": 35.71, "general": 32.14, "level1": 30.61, "level2": 20.51, "level3": 18.83, "multi1": 33.33, "multi2": 17.14, "multi3": 29.79}},
      {"model": "llava-onevision-qwen2-7b-ov-hf", "score": 20.27, "metrics": {"multi": 17.61, "logic": 22.01, "graph": 10.26, "math": 11.39, "science": 14.56, "file": 31.43, "general": 36.61, "level1": 26.67, "level2": 21.42, "level3": 8.79, "multi1": 19.05, "multi2": 22.86, "multi3": 8.51}},
      {"model": "Qwen2-VL-2B-Instruct", "score": 15.98, "metrics": {"multi": 17.61, "logic": 18.24, "graph": 17.09, "math": 9.49, "science": 17.72, "file": 13.57, "general": 31.61, "level1": 17.88, "level2": 17.06, "level3": 10.88, "multi1": 19.05, "multi2": 21.43, "multi3": 10.64}},
    ];
    return checked(rows, 24);
  },
};
export default board;
