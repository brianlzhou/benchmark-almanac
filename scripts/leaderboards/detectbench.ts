import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.11.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.12641';

export default {
  benchmark: 'detectbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DetectBench (EMNLP 2024 Findings, Table 4), licensed under CC BY 4.0.',
  parts: {
    dr_prompt: { name: 'DR Prompt Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    self_cot: { name: 'Self-CoT Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    complexity_cot: { name: 'Complexity-CoT Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    ps_cot: { name: 'PS-CoT Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    self_consistency: { name: 'Self-Consistency Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    naive_3shot: { name: 'Naive (3-shot) Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    auto_cot: { name: 'Auto-CoT (3-shot) Accuracy', group: 'Prompt Methods', unit: '%', better: 'higher' },
    naive_rougel: { name: 'Naive ROUGE-L F1', group: 'Evidence Quality', unit: '%', better: 'higher' },
  },
  headline:
    'Multiple-choice reasoning accuracy (%) under zero-shot Naive prompting in Table 4 of the DetectBench paper (EMNLP 2024 Findings), with all seven additional no-extra-information prompting methods and Naive ROUGE-L F1 in parts. Higher is better. Oracle rows with gold evidence or answers are excluded. Undated GPT-4-Turbo, GPT-3.5-Turbo, and GLM-4 API checkpoints are guarded.',
  aliases: {
    'ChatGLM3-6B-Chat': 'chatglm3-6b',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-7B-Base': 'llama-2-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Naive Questioning/i, /w\/ Extra Information/i, 3000);
    const models = [
      'GPT-4-Turbo (snapshot unspecified)',
      'GPT-3.5-Turbo (snapshot unspecified)',
      'GLM-4 (snapshot unspecified)',
      'ChatGLM3-6B-Chat',
      'ChatGLM3-6B-Base',
      'Llama-2-7B-Chat',
      'Llama-2-7B-Base',
    ];
    const methodKeys: Record<string, string> = {
      Naive: 'naive',
      'Naive (3-shot)': 'naive_3shot',
      'Self-CoT': 'self_cot',
      'Auto-CoT (3-shot)': 'auto_cot',
      'Self-Consistency': 'self_consistency',
      'Complexity-CoT': 'complexity_cot',
      'PS-CoT': 'ps_cot',
      'DR Prompt (ours)': 'dr_prompt',
    };
    const data: Record<string, number[]> = {};
    for (const line of sec.split(/\r?\n/)) {
      for (const [label, key] of Object.entries(methodKeys)) {
        const re = new RegExp(`^\\s*${label.replace(/[()]/g, '\\$&')}\\s+(.+)$`);
        const m = line.match(re);
        if (!m) continue;
        const nums = (m[1].match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
        if (nums.length === 14) data[key] = nums;
      }
    }
    if (!data.naive || Object.keys(data).length < 8) {
      throw new Error(`detectbench: expected 8 method rows, got ${Object.keys(data).length}`);
    }
    return models.map((model, idx) => {
      const rlIdx = idx * 2;
      const accIdx = idx * 2 + 1;
      return {
        model,
        score: data.naive[accIdx],
        metrics: {
          dr_prompt: data.dr_prompt[accIdx],
          self_cot: data.self_cot[accIdx],
          complexity_cot: data.complexity_cot[accIdx],
          ps_cot: data.ps_cot[accIdx],
          self_consistency: data.self_consistency[accIdx],
          naive_3shot: data.naive_3shot[accIdx],
          auto_cot: data.auto_cot[accIdx],
          naive_rougel: data.naive[rlIdx],
        },
      };
    });
  },
} satisfies Leaderboard;
