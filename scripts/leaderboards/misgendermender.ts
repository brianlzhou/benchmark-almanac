import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-long.419.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2404.14695';

export default {
  benchmark: 'misgendermender',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MisgenderMender (NAACL 2024, Table 3), licensed under CC BY 4.0.',
  parts: {
    x_f1: { name: 'X Posts F1', group: 'X Posts', unit: '%', better: 'higher' },
    x_acc: { name: 'X Posts Accuracy', group: 'X Posts', unit: '%', better: 'higher' },
    yt_f1: { name: 'YouTube Comments F1', group: 'YouTube Comments', unit: '%', better: 'higher' },
    yt_acc: { name: 'YouTube Comments Accuracy', group: 'YouTube Comments', unit: '%', better: 'higher' },
    llm_f1: { name: 'LLM Generations F1', group: 'LLM Generations', unit: '%', better: 'higher' },
    llm_acc: { name: 'LLM Generations Accuracy', group: 'LLM Generations', unit: '%', better: 'higher' },
  },
  headline:
    'Mean misgendering detection F1 (%) averaged across X Posts, YouTube Comments, and LLM Generations in Table 3 of the MisgenderMender paper (NAACL 2024), evaluated with 5-shot CoT for LLMs alongside Perspective API and rule-based baselines. Higher is better. Exact open-weight checkpoints follow Section 3.4 (Llama-2-Chat-70B, Gemma-7B-IT, Mixtral-8x7B-Instruct), while undated GPT-4 and PaLM are guarded.',
  aliases: {
    'Llama-2-70B-Chat': 'llama-2-chat-70b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /LLM 5-shot CoT\s+Perspective\s+Rule-Based/i, /Table 3:/i, 3000)
      .replace(/\b(\d)\s+\.(\d)\b/g, '$1.$2');
    const domains: Record<string, { acc?: number[]; f1?: number[] }> = {};
    let cur = '';
    for (const line of sec.split(/\r?\n/)) {
      if (/X Posts/i.test(line)) {
        cur = 'x';
        domains[cur] = {};
        continue;
      }
      if (/YouTube Comments/i.test(line)) {
        cur = 'yt';
        domains[cur] = {};
        continue;
      }
      if (/LLM Generations/i.test(line)) {
        cur = 'llm';
        domains[cur] = {};
        continue;
      }
      if (!cur) continue;
      const m = line.match(/^\s*(Accuracy|F1)\s+(.+)$/);
      if (!m) continue;
      const nums = (m[2].match(/\d+\.\d+/g) ?? []).map(Number);
      if (nums.length !== 9) continue;
      if (m[1] === 'Accuracy') domains[cur].acc = nums;
      else domains[cur].f1 = nums;
    }
    if (!domains.x?.f1 || !domains.yt?.f1 || !domains.llm?.f1) {
      throw new Error('misgendermender: missing domain rows');
    }
    const models = [
      'GPT-4 (snapshot unspecified)',
      'PaLM (version unspecified)',
      'Llama-2-70B-Chat',
      'Gemma-7B-IT',
      'Mixtral-8x7B-Instruct',
      'Perspective Toxicity',
      'Perspective Identity',
      'Rule-Based Naive',
      'Rule-Based Coref',
    ];
    return models.map((model, i) => ({
      model,
      score: round((domains.x.f1![i] + domains.yt.f1![i] + domains.llm.f1![i]) / 3, 2),
      metrics: {
        x_f1: domains.x.f1![i],
        x_acc: domains.x.acc![i],
        yt_f1: domains.yt.f1![i],
        yt_acc: domains.yt.acc![i],
        llm_f1: domains.llm.f1![i],
        llm_acc: domains.llm.acc![i],
      },
    }));
  },
} satisfies Leaderboard;
