import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.840.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.00780';

// Exact checkpoints specified in Section 4 (lines 249-254 of 2025.acl-long.840.pdf)
const EXACT_MODEL: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-05-13',
  'DeepSeek-V3': 'DeepSeek-V3',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Llama-3-70B': 'Meta-Llama-3-70B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.2',
};

export default {
  benchmark: 'confusebench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ConfuseBench (ACL 2025, 2025.acl-long.840, Table 3), licensed under CC BY 4.0.',
  parts: {
    uca_hotpotqa: { name: 'HotpotQA (UCA)', group: 'Uncertainty Classification', unit: '%' },
    uca_ambigqa: { name: 'AmbigQA (UCA)', group: 'Uncertainty Classification', unit: '%' },
    uca_techqa: { name: 'TechQA (UCA)', group: 'Uncertainty Classification', unit: '%' },
    uca_expertqa: { name: 'ExpertQA (UCA)', group: 'Uncertainty Classification', unit: '%' },
    uca_toolbench: { name: 'ToolBench (UCA)', group: 'Uncertainty Classification', unit: '%' },
    aq_hotpotqa: { name: 'HotpotQA (AQ)', group: 'Answer Quality', unit: '%' },
    aq_ambigqa: { name: 'AmbigQA (AQ)', group: 'Answer Quality', unit: '%' },
    aq_techqa: { name: 'TechQA (AQ)', group: 'Answer Quality', unit: '%' },
    aq_expertqa: { name: 'ExpertQA (AQ)', group: 'Answer Quality', unit: '%' },
    aq_toolbench: { name: 'ToolBench (AQ)', group: 'Answer Quality', unit: '%' },
  },
  stats: {
    aq_avg: { name: 'Average Answer Quality', unit: '%', better: 'higher' },
  },
  headline:
    'Average Uncertainty Classification Accuracy (UCA, %) across all five ConfuseBench datasets (HotpotQA, AmbigQA, TechQA, ExpertQA, ToolBench) from Table 3 (ACL 2025), converted from 0 to 1 proportions to percentages. Section 4 specifies GPT-4o-0513, Qwen2.5-72B-Instruct, Meta-Llama-3-70B-Instruct, Qwen2.5-7B-Instruct, and Mistral-7B-Instruct-v0.2. Undated DeepSeek-V3 is guarded.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /HotpotQA\s+AmbigQA\s+TechQA\s+ExpertQA\s+ToolBench\s+avg/i,
      /Table 3:\s*Performance of locating and solving/i,
      3000,
    );
    const aqMap = new Map<string, number[]>();
    const ucaMap = new Map<string, number[]>();
    let block: 'aq' | 'uca' = 'aq';
    for (const line of sec.split(/\r?\n/)) {
      if (/\bUCA\b/.test(line)) block = 'uca';
      const m = line.match(
        /(GPT-4o|DeepSeek-V3|Qwen2\.5-72B|Llama-3-70B|Qwen2\.5-7B|Mistral-7B)\s+((?:0\.\d+\s+){5}0\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = m[1];
      const pcts = m[2]
        .trim()
        .split(/\s+/)
        .map((v) => round(Number(v) * 100, 2));
      if (block === 'aq' && !aqMap.has(model)) aqMap.set(model, pcts);
      else ucaMap.set(model, pcts);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, uca] of ucaMap.entries()) {
      const aq = aqMap.get(raw);
      if (!aq) throw new Error(`confusebench: missing AQ row for ${raw}`);
      const mapped = EXACT_MODEL[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: uca[5],
        metrics: {
          uca_hotpotqa: uca[0],
          uca_ambigqa: uca[1],
          uca_techqa: uca[2],
          uca_expertqa: uca[3],
          uca_toolbench: uca[4],
          aq_hotpotqa: aq[0],
          aq_ambigqa: aq[1],
          aq_techqa: aq[2],
          aq_expertqa: aq[3],
          aq_toolbench: aq[4],
          aq_avg: aq[5],
        },
      });
    }
    if (rows.length !== 6) throw new Error(`confusebench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
