import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.712/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.712.pdf';

const MODELS: Record<string, { model: string; setting?: string }> = {
  'GPT-4o': { model: 'GPT-4o (Nov 2024)' },
  'GPT-5R': { model: 'GPT-5', setting: 'low' },
  'GPT-5.4R': { model: 'GPT-5.4', setting: 'low' },
  'Llama-70B': { model: 'Llama-3.3-70B-Instruct' },
  'Llama-8B': { model: 'Llama-3.1-8B-Instruct' },
  'Llama-3B': { model: 'Llama-3.2-3B-Instruct' },
  'Qwen-32BR': { model: 'Qwen3-32B' },
  'DSeek-R1R': { model: 'DeepSeek-R1-Distill-Llama-70B' },
};

const board: Leaderboard = {
  benchmark: 'misconceptionbench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 1, 2, and 3 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Task B misconception generation Hit@1 (%) from Table 2 across all 1,474 distractors, with Task A matching accuracies and Task C response-distribution metrics in parts and stats.',
  parts: {
    taskAK2: { name: 'Task A (K=2)', group: 'Task A matching', note: 'Misconception matching accuracy (%) with two candidate codes (Table 1).' },
    taskAK3: { name: 'Task A (K=3)', group: 'Task A matching', note: 'Misconception matching accuracy (%) with three candidate codes (Table 1).' },
    taskAK4: { name: 'Task A (K=4)', group: 'Task A matching', note: 'Misconception matching accuracy (%) with four candidate codes (Table 1).' },
    taskAK5: { name: 'Task A (K=5)', group: 'Task A matching', note: 'Misconception matching accuracy (%) with five candidate codes (Table 1).' },
    taskCF1: { name: 'Task C shift F1', group: 'Task C prediction', note: 'Binary F1 (%) for identifying empirically grade-band-differentiating items (Table 3).' },
  },
  stats: {
    taskBHit3: { name: 'Task B Hit@3', unit: '%', better: 'higher', note: 'Misconception generation Hit@3 against the taxonomy retriever (Table 2).' },
    taskBHit5: { name: 'Task B Hit@5', unit: '%', better: 'higher', note: 'Misconception generation Hit@5 against the taxonomy retriever (Table 2).' },
    taskBHit10: { name: 'Task B Hit@10', unit: '%', better: 'higher', note: 'Misconception generation Hit@10 against the taxonomy retriever (Table 2).' },
    taskCDiffRate: { name: 'Task C predicted shift rate', unit: '%', note: 'Percentage of items predicted to shift across grade bands 6 to 8 vs 9 to 12 (Table 3).' },
    taskCJsd: { name: 'Task C mean JSD', unit: 'score', better: 'lower', note: 'Mean Jensen-Shannon divergence in bits to empirical student response distributions (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Table\s+1:\s+Task A accuracy/i, /Note\.\s+∆3/i, 3000);
    const t23Sec = sliceBetween(text, /Table\s+2:\s+Task B misconception generation/i, /Note\.\s+H@K/i, 4000);

    const t1 = new Map<string, number[]>();
    for (const line of t1Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT-4o|GPT-5\.4R|GPT-5R|Llama-70B|Llama-8B|Llama-3B|Qwen-32BR|DSeek-R1R)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (m) t1.set(m[1], [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])]);
    }

    const t2 = new Map<string, number[]>();
    const t3 = new Map<string, number[]>();
    for (const line of t23Sec.split(/\r?\n/)) {
      const left = line.match(/^\s*(GPT-4o|GPT-5\.4R|GPT-5R|Llama-70B|Llama-8B|Llama-3B|Qwen-32BR|DSeek-R1R)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (left) {
        t2.set(left[1], [Number(left[2]), Number(left[3]), Number(left[4]), Number(left[5])]);
      }
      const right = line.slice(55).match(/(GPT-4o|GPT-5\.4R|GPT-5R|Llama-70B|Llama-8B|Llama-3B|Qwen-32BR|DSeek-R1R)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (right) {
        t3.set(right[1], [Number(right[2]), Number(right[3]), Number(right[4])]);
      }
    }

    if (t1.size < 8 || t2.size < 8 || t3.size < 8) {
      throw new Error(`misconceptionbench: expected 8 models in Tables 1-3, got ${t1.size}, ${t2.size}, ${t3.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [key, info] of Object.entries(MODELS)) {
      const a = t1.get(key);
      const b = t2.get(key);
      const c = t3.get(key);
      if (!a || !b || !c) throw new Error(`misconceptionbench: missing data for ${key}`);
      rows.push({
        model: info.model,
        ...(info.setting ? { setting: info.setting } : {}),
        score: b[0],
        metrics: {
          taskAK2: a[0],
          taskAK3: a[1],
          taskAK4: a[2],
          taskAK5: a[3],
          taskBHit3: b[1],
          taskBHit5: b[2],
          taskBHit10: b[3],
          taskCF1: round(c[1] * 100, 1),
          taskCDiffRate: c[0],
          taskCJsd: c[2],
        },
      });
    }
    return rows;
  },
};

export default board;
