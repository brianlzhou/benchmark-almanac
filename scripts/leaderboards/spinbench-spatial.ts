import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25390';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (s === 'gpt-4o') return { model: guardSnapshot('gpt-4o') };
  if (s === 'gemini-2.5-pro') return { model: guardSnapshot('gemini-2.5-pro') };
  if (s === 'claude-sonnet-4-20250514') return { model: 'Claude Sonnet 4' };
  if (s === 'claude-3-5-haiku') return { model: 'Claude 3.5 Haiku' };
  if (s === 'gpt-5') return { model: 'GPT-5' };
  if (s === 'gpt-4.1') return { model: 'GPT-4.1' };
  if (s === 'o4-mini') return { model: 'o4-mini' };
  if (s === 'Cosmos-Reason1-cot-7B') return { model: 'Cosmos-Reason1-7B', setting: 'CoT' };
  if (s === 'SpaceThinker-Qwen2.5VL-3B-cot') return { model: 'SpaceThinker-Qwen2.5VL-3B', setting: 'CoT' };
  if (s === 'SpaceOm-cot') return { model: 'SpaceOm', setting: 'CoT' };

  const tableMap: Record<string, string> = {
    OpenGVLab_InternVL3_5_38B: 'InternVL3.5-38B',
    OpenGVLab_InternVL3_38B: 'InternVL3-38B',
    OpenGVLab_InternVL3_5_14B: 'InternVL3.5-14B',
    OpenGVLab_InternVL3_14B: 'InternVL3-14B',
    OpenGVLab_InternVL3_9B: 'InternVL3-9B',
    OpenGVLab_InternVL3_5_8B: 'InternVL3.5-8B',
    OpenGVLab_InternVL3_8B: 'InternVL3-8B',
    OpenGVLab_InternVL3_5_4B: 'InternVL3.5-4B',
    OpenGVLab_InternVL3_5_2B: 'InternVL3.5-2B',
    OpenGVLab_InternVL3_5_1B: 'InternVL3.5-1B',
    OpenGVLab_InternVL3_2B: 'InternVL3-2B',
    OpenGVLab_InternVL3_1B: 'InternVL3-1B',
    OpenGVLab_InternVL2_5_8B: 'InternVL2.5-8B',
    OpenGVLab_InternVL2_5_4B: 'InternVL2.5-4B',
    OpenGVLab_InternVL2_5_2B: 'InternVL2.5-2B',
    OpenGVLab_InternVL2_5_1B: 'InternVL2.5-1B',
    Qwen_Qwen3_VL_8B_Instruct: 'Qwen3-VL-8B-Instruct',
    Qwen_Qwen3_VL_30B_A3B_Instruct: 'Qwen3-VL-30B-A3B-Instruct',
    Qwen_Qwen3_VL_4B_Instruct: 'Qwen3-VL-4B-Instruct',
    Qwen_Qwen2_5_VL_32B_Instruct: 'Qwen2.5-VL-32B',
    'Qwen_Qwen2.5_VL_32B_Instruct': 'Qwen2.5-VL-32B',
    'Qwen_Qwen2.5_VL_7B_Instruct': 'Qwen2.5-VL-7B',
    'Qwen_Qwen2.5_VL_3B_Instruct': 'Qwen2.5-VL-3B',
    Qwen_Qwen2_VL_7B_Instruct: 'Qwen2-VL-7B-Instruct',
    Qwen_Qwen2_VL_2B_Instruct: 'Qwen2-VL-2B-Instruct',
    'llava-onevision-qwen2-7b-ov-hf': 'LLaVA-OneVision 7B',
    openbmb_MiniCPM_V_2_6: 'MiniCPM-V-2_6',
    allenai_Molmo_7B_D_0924: 'Molmo-7B-D',
    llava_hf_llava_interleave_qwen_7b_hf: 'LLaVA-NeXT-Interleave-7B',
    google_gemma_3_27b_it: 'Gemma-3-27B',
    google_gemma_3_12b_it: 'Gemma-3-12B',
    google_gemma_3_4b_it: 'Gemma-3-4B',
    'microsoft_Phi_3.5_vision_instruct': 'Phi-3.5-vision-instruct',
    internlm_internlm_xcomposer2d5_7b: 'InternLM-XComposer2.5-7B',
  };
  return { model: tableMap[s] ?? s };
}

export default {
  benchmark: 'spinbench-spatial',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpinBench (arXiv:${ARXIV}, Table 5), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    consistency: { name: 'Consistency', unit: '%', better: 'higher' },
    perfectRate: { name: 'Perfect Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Overall spatial reasoning accuracy (%) from Table 5 of SpinBench (arXiv:2509.25390), with Consistency (%) and Perfect Rate (%) in parts. Higher is better. Undated gpt-4o and gemini-2.5-pro are guarded, CoT variants of spatial reasoning models are labeled via setting, and a duplicate Qwen2.5-VL-32B-Instruct row in Table 5 is deduplicated keeping its first entry.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-4.1': 'gpt-4-1',
    'o4-mini': 'o4-mini',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude 3.5 Haiku': 'claude-3-5-haiku',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'InternVL3.5-14B': 'internvl3-5-14b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-4B': 'internvl3-5-4b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-14B': 'internvl3-14b',
    'InternVL3-9B': 'internvl3-9b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-2B': 'internvl3-2b',
    'InternVL3-1B': 'internvl3-1b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL2.5-4B': 'internvl2-5-4b',
    'InternVL2.5-2B': 'internvl2-5-2b',
    'InternVL2.5-1B': 'internvl2-5-1b',
    'Qwen3-VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-4B-Instruct': 'qwen3-vl-4b-instruct',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'LLaVA-OneVision 7B': 'llava-onevision-7b',
    'MiniCPM-V-2_6': 'minicpm-v-2-6',
    'Molmo-7B-D': 'molmo-7b-d',
    'LLaVA-NeXT-Interleave-7B': 'llava-next-interleave-qwen-7b',
    'Gemma-3-27B': 'gemma-3-27b',
    'Gemma-3-12B': 'gemma-3-12b',
    'Gemma-3-4B': 'gemma-3-4b',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 5:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Perfect Rate (%)')),
    );
    if (!t) throw new Error('spinbench-spatial: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of t.rows.slice(1)) {
      if (r.length < 4) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const acc = firstNum(r[1]);
      const consistency = firstNum(r[2]);
      const perfectRate = firstNum(r[3]);
      if (acc === undefined || consistency === undefined || perfectRate === undefined) continue;
      const mapped = mapModel(rawModel);
      const key = `${mapped.model}\u0000${mapped.setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const row: LeaderboardRow = {
        model: mapped.model,
        score: acc,
        metrics: { consistency, perfectRate },
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }
    if (rows.length !== 47) throw new Error(`spinbench-spatial: expected 47 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
