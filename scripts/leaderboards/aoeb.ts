import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhang26hf/zhang26hf.pdf';

const MODEL_MAP: Record<string, string> = {
  BGELarge: 'BGE-Large',
  'BGE-m3': 'BGE-M3',
  mE5: 'multilingual-e5-large',
  mGTE: 'gte-multilingual-base',
  'Nomic-v2': 'nomic-embed-text-v2',
  E5Mistral: 'e5-mistral-7b-instruct',
  'NV-Embed-v2': 'NV-Embed-v2',
  Qwen38B: 'Qwen3-Embedding-8B',
  GME2B: 'GME-Qwen2-VL-2B',
  GME7B: 'GME-Qwen2-VL-7B',
  mmE5: 'mmE5-mLlama-11B',
  'Jina-v4': 'jina-embeddings-v4',
  Qwen3VL2B: 'Qwen3-VL-Embedding-2B',
  'VLM2Vec-v2': 'VLM2Vec-V2',
};

const board: Leaderboard = {
  benchmark: 'aoeb',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/zhang26hf.html',
  feed: FEED,
  terms: 'Tables 2 and 3 from the AOEB ICML 2026 paper (PMLR v306, CC BY 4.0).',
  headline: 'Overall retrieval score averaged across all 43 datasets of the unified text-only AOEB-T benchmark (Avg.43, Table 3) covering both text and multimodal embedding models, with five capability scores in parts and full 64-dataset multimodal AOEB score (Table 2) in stats.',
  parts: {
    deepQa: { name: 'Deep QA Retrieval', unit: 'score' },
    tool: { name: 'Tool Retrieval', unit: 'score' },
    code: { name: 'Code Retrieval', unit: 'score' },
    reasoning: { name: 'Reasoning Retrieval', unit: 'score' },
    memory: { name: 'Memory Retrieval', unit: 'score' },
  },
  stats: {
    avgByType: { name: 'Type-Balanced Average (Avg.Type)', unit: 'score' },
    multimodalAvg64: { name: 'Multimodal AOEB Avg.64 (Table 2)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Table 2\.\s*AOEB multimodal evaluation results/, /Table 3\./, 4500);
    const t3 = sliceBetween(text, /Table 3\.\s*AOEB-T text-only evaluation results/, /Table 4\.|Table 5\.|4\.\s*Analysis|5\.\s*Analysis/, 5500);

    const mmMap = new Map<string, number>();
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+\d+\s+\d+(?:\.\d+)?B\s+\d+\s+(\d+\.\d{2})\s+(\d+\.\d{2})\b/);
      if (m) mmMap.set(m[1].trim(), Number(m[3]));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+\d+\s+\d+(?:\.\d+)?B\s+\d+\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const mm = mmMap.get(raw);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: Number(m[3]),
        metrics: {
          avgByType: Number(m[2]),
          deepQa: Number(m[4]),
          tool: Number(m[5]),
          code: Number(m[6]),
          reasoning: Number(m[7]),
          memory: Number(m[8]),
          ...(mm !== undefined ? { multimodalAvg64: mm } : {}),
        },
      });
    }
    if (rows.length < 12) throw new Error('AOEB Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
