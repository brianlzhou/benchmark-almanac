import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.87.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2310.14820';

export default {
  benchmark: 'alcuna',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ALCUNA (EMNLP 2023, Table 1), licensed under CC BY 4.0.',
  parts: {
    zs_ku: { name: 'Zero-Shot Knowledge Understanding', group: 'Zero-Shot Vanilla', unit: '%', better: 'higher' },
    zs_kd: { name: 'Zero-Shot Knowledge Differentiation', group: 'Zero-Shot Vanilla', unit: '%', better: 'higher' },
    zs_ka: { name: 'Zero-Shot Knowledge Association', group: 'Zero-Shot Vanilla', unit: '%', better: 'higher' },
    zs_cot_avg: { name: 'Zero-Shot CoT Avg', group: 'Prompt Variants', unit: '%', better: 'higher' },
    fs_vanilla_avg: { name: 'Few-Shot Vanilla Avg', group: 'Prompt Variants', unit: '%', better: 'higher' },
    fs_cot_avg: { name: 'Few-Shot CoT Avg', group: 'Prompt Variants', unit: '%', better: 'higher' },
  },
  headline:
    'Zero-shot Vanilla average accuracy (%) across Knowledge Understanding (KU), Differentiation (KD), and Association (KA) on artificial entities in Table 1 of the ALCUNA paper (EMNLP 2023), with KU/KD/KA breakdowns and CoT/Few-Shot averages in parts. Higher is better. Exact model sizes follow Section 4.1 (Alpaca-7B, Vicuna-13B, ChatGLM-6B), and undated ChatGPT is guarded.',
  aliases: {
    'ChatGLM-6B': 'chatglm-6b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Zero-Shot-Vanilla\s+Zero-Shot-CoT/i, /Table 1:/i, 2000);
    const blocks = sec.split(/Few-Shot-Vanilla/i);
    if (blocks.length < 2) throw new Error('alcuna: Few-Shot block not found');

    const parseBlock = (blk: string) => {
      const res: Record<string, number[]> = {};
      for (const line of blk.split(/\r?\n/)) {
        const m = line.match(/^\s*(KU|KD|KA|Avg\.)\s+(.+)$/);
        if (!m) continue;
        const nums = (m[2].match(/\d+\.\d+/g) ?? []).map(Number);
        if (nums.length === 8) res[m[1]] = nums;
      }
      return res;
    };

    const zs = parseBlock(blocks[0]);
    const fs = parseBlock(blocks[1]);
    if (!zs['Avg.'] || !fs['Avg.']) throw new Error('alcuna: missing Avg rows');

    const models = [
      'GPT-3.5-Turbo (snapshot unspecified)',
      'Alpaca-7B',
      'Vicuna-13B',
      'ChatGLM-6B',
    ];
    return models.map((model, i) => ({
      model,
      score: zs['Avg.'][i],
      metrics: {
        zs_ku: zs.KU[i],
        zs_kd: zs.KD[i],
        zs_ka: zs.KA[i],
        zs_cot_avg: zs['Avg.'][i + 4],
        fs_vanilla_avg: fs['Avg.'][i],
        fs_cot_avg: fs['Avg.'][i + 4],
      },
    }));
  },
} satisfies Leaderboard;
