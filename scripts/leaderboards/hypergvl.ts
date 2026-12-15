import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1901.pdf';

// Qwen3-VL-8B omits Instruct vs Thinking in the paper and GPT-4o omits snapshot date,
// so both are guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'LLaVA-1.5-7B': 'LLaVA-1.5-7B',
  'LLaVA-Next-7B': 'LLaVA-NeXT-7B',
  'Molmo-7B-D-0924': 'Molmo-7B-D-0924',
  'InternVL2.5-8B': 'InternVL2.5-8B',
  'GLM-4V-9B': 'GLM-4V-9B',
  'InternVL3-8B': 'InternVL3-8B',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen3-VL-8B': 'Qwen3-VL-8B',
  'Gemma3-12B': 'Gemma 3 12B',
  'Deepseek-VL2-27B': 'DeepSeek-VL2',
  'GPT-4o': 'GPT-4o',
  'Gemini-3 Flash': 'Gemini 3 Flash',
};

const board: Leaderboard = {
  benchmark: 'hypergvl',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1901/',
  feed: FEED,
  terms: 'Table 3 from the HyperGVL EMNLP 2026 paper (2026.emnlp-main.1901, ACL Anthology, CC BY 4.0).',
  headline: 'Overall hypergraph QA accuracy (%) averaged across all twelve Understanding and Reasoning tasks (mean of Avg.U and Avg.R from Table 3), with category averages and per-task accuracy in parts.',
  parts: {
    understanding: { name: 'Understanding Average (Avg.U)', unit: '%' },
    reasoning: { name: 'Reasoning Average (Avg.R)', unit: '%' },
    vc: { name: 'Vertex Counting (VC)', group: 'Understanding', unit: '%' },
    hec: { name: 'Hyperedge Counting (HEC)', group: 'Understanding', unit: '%' },
    ne: { name: 'Neighborhood (Ne)', group: 'Understanding', unit: '%' },
    dvc: { name: 'Degree-Constrained Vertex Counting (DVC)', group: 'Understanding', unit: '%' },
    oec: { name: 'Order-Constrained Hyperedge Counting (OEC)', group: 'Understanding', unit: '%' },
    one: { name: 'Order-Constrained Neighborhood (ONe)', group: 'Understanding', unit: '%' },
    osp: { name: 'Optimal Shortest Path (OSP)', group: 'Reasoning', unit: '%' },
    omf: { name: 'Optimal Maximum Flow (OMF)', group: 'Reasoning', unit: '%' },
    ism: { name: 'Isomorphism (ISM)', group: 'Reasoning', unit: '%' },
    threeCl: { name: '3-Coloring (3-CL)', group: 'Reasoning', unit: '%' },
    shc: { name: 'Shortest Hamiltonian Cycle (SHC)', group: 'Reasoning', unit: '%' },
    hhm: { name: 'Hypergraph Hamiltonian Matching (HHM)', group: 'Reasoning', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Understanding\s+Reasoning/,
      /Table 3:\s*Model performance \(Acc\) on HyperGVL benchmark/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+)(?:\s+\d+\.\d+){13})\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      // 0..5: VC, HEC, Ne, DVC, OEC, ONe; 6: Avg.U; 7..12: OSP, OMF, ISM, 3-CL, SHC, HHM; 13: Avg.R
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((nums[6] + nums[13]) / 2, 2),
        metrics: {
          understanding: nums[6],
          reasoning: nums[13],
          vc: nums[0],
          hec: nums[1],
          ne: nums[2],
          dvc: nums[3],
          oec: nums[4],
          one: nums[5],
          osp: nums[7],
          omf: nums[8],
          ism: nums[9],
          threeCl: nums[10],
          shc: nums[11],
          hhm: nums[12],
        },
      });
    }
    if (rows.length < 12) throw new Error('HyperGVL Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
