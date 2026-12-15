import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.tacl-1.71.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen 3 Next (3B-80B)': 'Qwen3-Next-80B-A3B',
  'Qwen 3 Next: NR (3B-80B)': 'Qwen3-Next-80B-A3B-Instruct',
  'GPT OSS 120B (5B-117B)': 'gpt-oss-120b',
  'GPT OSS 20B (3B-21B)': 'gpt-oss-20b',
  'Qwen 3 (22B-235B)': 'Qwen3-235B-A22B-Thinking-2507',
  'Qwen 3 (3B-30B)': 'Qwen3-30B-A3B-Thinking-2507',
  'Magistral Small 2507 (24B)': 'Magistral-Small-2507',
  'DeepSeek R1 Qwen 2.5 (32B)': 'DeepSeek-R1-Distill-Qwen-32B',
  'DeepSeek R1 Llama 3.3 (70B)': 'DeepSeek-R1-Distill-Llama-70B',
  'DeepSeek R1 Llama 3.1 (8B)': 'DeepSeek-R1-Distill-Llama-8B',
  'Qwen 3 (14B)': 'Qwen3-14B',
  'Qwen 3 (32B)': 'Qwen3-32B',
  'Qwen 3 (8B)': 'Qwen3-8B',
  'Qwen 3 (4B)': 'Qwen3-4B',
  'Qwen 3 (1.7B)': 'Qwen3-1.7B',
  'Qwen 3 (0.6B)': 'Qwen3-0.6B',
  'QwQ (32B)': 'QwQ-32B',
  'Qwen 2.5 (72B)': 'Qwen2.5-72B-Instruct',
  'Llama 4 Maverick (17B-400B)': 'Llama 4 Maverick',
  'Llama 4 Scout (17B-109B)': 'Llama 4 Scout',
  'Qwen 2.5 (14B): 1M': 'Qwen2.5-14B-Instruct-1M',
  'Qwen 2.5 (7B): 1M': 'Qwen2.5-7B-Instruct-1M',
  'Llama 3.3 (70B)': 'Llama-3.3-70B-Instruct',
  'Gemma 3 IT (27B)': 'Gemma 3 27B',
  'Llama 3.1 (8B)': 'Llama-3.1-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'llamadrs',
  static: 'paper',
  url: 'https://aclanthology.org/2026.tacl-1.71/',
  feed: FEED,
  terms: 'Table 2 from the LLAMADRS TACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Direct total-score mean absolute error (DTS MAE) on 0 to 60 MADRS psychiatric severity prediction across 541 clinical interviews.',
  stats: {
    itsMae: { name: 'Item-Sum MAE', unit: 'score', better: 'lower', note: 'Total MADRS MAE computed by summing item-level predictions.' },
    dtsF1: { name: 'Direct Screening F1', unit: 'score', better: 'higher', note: 'Binary screening F1 for moderate-to-severe depression (MADRS >= 20) from direct total scores.' },
    itsF1: { name: 'Item-Sum Screening F1', unit: 'score', better: 'higher', note: 'Binary screening F1 for moderate-to-severe depression (MADRS >= 20) from summed item predictions.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Total-score evaluation/, /the model fails to produce a score/, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(?:MoE|Dense)\s+\d+[km]\s+(\d+(?:\.\d+)?)\s*±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\s*±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\s*±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)\s*±\d+(?:\.\d+)?\s*$/,
      );
      if (!m) continue;
      const rawLabel = cleanCell(m[1]);
      if (!rawLabel || isRefRow(rawLabel)) continue;
      const model = MODEL_MAP[rawLabel] ?? guardSnapshot(rawLabel);
      rows.push({
        model,
        score: Number(m[2]),
        metrics: {
          itsMae: Number(m[3]),
          dtsF1: Number(m[4]),
          itsF1: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
