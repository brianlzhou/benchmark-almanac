import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'LLaMA-4-Scout': 'Llama 4 Scout',
  'LLaMA-4-Maverick': 'Llama 4 Maverick',
  'Claude-Sonnet-4': 'Claude Sonnet 4',
  'Qwen3-VL-30B-Thinking': 'Qwen3-VL-30B-A3B-Thinking',
};

const board: Leaderboard = {
  benchmark: 'medreamm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.881/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.881.pdf',
  terms: 'Table 2 from the MedReaMM paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Top-5 Primary Diagnosis Recall under ICD-11 code matching (%, scaled 0 to 100) across all 625 expert-validated clinical cases from Table 2.',
  stats: {
    top5PrimarySem: { name: 'Top-5 Primary Recall (Semantic)', unit: '%', better: 'higher' },
    top5CompleteIcd: { name: 'Top-5 Complete Recall (ICD-11)', unit: '%', better: 'higher' },
    top5CompleteSem: { name: 'Top-5 Complete Recall (Semantic)', unit: '%', better: 'higher' },
    top10PrimaryIcd: { name: 'Top-10 Primary Recall (ICD-11)', unit: '%', better: 'higher' },
    top10PrimarySem: { name: 'Top-10 Primary Recall (Semantic)', unit: '%', better: 'higher' },
    top10CompleteIcd: { name: 'Top-10 Complete Recall (ICD-11)', unit: '%', better: 'higher' },
    top10CompleteSem: { name: 'Top-10 Complete Recall (Semantic)', unit: '%', better: 'higher' },
    top1Icd: { name: 'Top-1 Primary Accuracy (ICD-11)', unit: '%', better: 'higher' },
    top1Sem: { name: 'Top-1 Primary Accuracy (Semantic)', unit: '%', better: 'higher' },
    mrrIcd: { name: 'MRR (ICD-11)', unit: '%', better: 'higher', note: 'Mean Reciprocal Rank scaled by 100 under ICD-11 code matching.' },
    ndcg10Icd: { name: 'NDCG@10 (ICD-11)', unit: '%', better: 'higher', note: 'Normalized Discounted Cumulative Gain at 10 scaled by 100 under ICD-11 matching.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Top-5\s+Top-10[\s\S]*?Models\s+Primary\s+Complete/, /Table\s+2:\s*Performance of 23/, 6000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.+-]*)\s+((?:\d+\.\d+\s+){13}\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = m[1].trim();
      const model = MODEL_MAP[rawName] ?? guardSnapshot(rawName);
      const n = m[2].trim().split(/\s+/).map(Number);
      out.push({
        model,
        score: n[0],
        metrics: {
          top5PrimarySem: n[1],
          top5CompleteIcd: n[2],
          top5CompleteSem: n[3],
          top10PrimaryIcd: n[4],
          top10PrimarySem: n[5],
          top10CompleteIcd: n[6],
          top10CompleteSem: n[7],
          top1Icd: n[8],
          top1Sem: n[9],
          mrrIcd: n[10],
          ndcg10Icd: n[12],
        },
      });
    }
    if (out.length !== 23) throw new Error(`medreamm: expected 23 rows, got ${out.length}`);
    return out;
  },
};

export default board;
