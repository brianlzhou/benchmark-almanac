import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.22228';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemini-2.5-pro') return guardSnapshot('Gemini-2.5-pro');
  if (s === 'DeepSeek-vl2-tiny') return 'DeepSeek-VL2-Tiny';
  if (s === 'DeepSeek-vl2') return 'DeepSeek-VL2';
  if (s === 'MiniCPM-V 2.6-8B') return 'MiniCPM-V-2_6';
  if (s === 'Qwen2.5-vl-3B') return 'Qwen2.5-VL-3B';
  if (s === 'Qwen2.5-vl-7B') return 'Qwen2.5-VL-7B';
  if (s === 'Qwen2.5-vl-72B') return 'Qwen2.5-VL-72B';
  if (s === 'LLaVA-1.5-7B') return 'LLaVA-v1.5-7B';
  if (s === 'LLaVA-v1.6-mistral-7B') return 'LLaVA-v1.6-Mistral-7B';
  if (s === 'Phi-3.5') return 'Phi-3.5-vision-instruct';
  if (s === 'Phi-4') return 'Phi-4-multimodal';
  if (s === 'Idefics3-8B') return 'Idefics3-8B-Llama3';
  if (s === 'Aya-vision-8b') return 'Aya Vision 8B';
  if (s === 'Gemma-3-4b') return 'Gemma-3-4B';
  if (s === 'Gemma-3-27b') return 'Gemma-3-27B';
  return s;
}

export default {
  benchmark: 'urbanfeel',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UrbanFeel (arXiv:${ARXIV}, Table 1), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    dee: { name: 'Dominant Element Extraction', group: 'Static Scene Perception', unit: '%', better: 'higher' },
    cr: { name: 'City Recognition', group: 'Static Scene Perception', unit: '%', better: 'higher' },
    spm: { name: 'Same-Place Matching', group: 'Static Scene Perception', unit: '%', better: 'higher' },
    tcr: { name: 'Time-Consistent Recognition', group: 'Temporal Change Perception', unit: '%', better: 'higher' },
    fsi: { name: 'Future Scene Inference', group: 'Temporal Change Perception', unit: '%', better: 'higher' },
    pcr: { name: 'Physical Change Recognition', group: 'Temporal Change Perception', unit: '%', better: 'higher' },
    tsr: { name: 'Temporal Sequence Ranking', group: 'Temporal Change Perception', unit: '%', better: 'higher' },
    scr: { name: 'Subjective Change Recognition', group: 'Temporal Change Perception', unit: '%', better: 'higher' },
    gp: { name: 'Global Perception', group: 'Subjective Perception Consistency', unit: '%', better: 'higher' },
    lp: { name: 'Local Perception', group: 'Subjective Perception Consistency', unit: '%', better: 'higher' },
    cp: { name: 'Comparative Perception', group: 'Subjective Perception Consistency', unit: '%', better: 'higher' },
  },
  headline:
    'Overall zero-shot accuracy (%) across all eleven urban streetscape perception tasks in Table 1 of UrbanFeel (arXiv:2509.22228), with Static Scene, Temporal Change, and Subjective Perception tasks in parts. Higher is better. Human and Random baselines are excluded, Phi-3.5 and Phi-4 map to their multimodal vision checkpoints, and undated GPT-4o and Gemini 2.5 Pro are guarded.',
  aliases: {
    'DeepSeek-VL2-Tiny': 'deepseek-vl2-tiny',
    'DeepSeek-VL2': 'deepseek-vl2',
    'MiniCPM-V-2_6': 'minicpm-v-2-6',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.6-Mistral-7B': 'llava-v1-6-mistral-7b',
    'InternVL3-2B': 'internvl3-2b',
    'InternVL3-8B': 'internvl3-8b',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
    'Phi-4-multimodal': 'phi-4-multimodal',
    'Idefics3-8B-Llama3': 'idefics3-8b-llama3',
    'Mistral-Small-3.1-24B': 'mistral-small-3-1',
    Aria: 'aria',
    'Aya Vision 8B': 'aya-vision-8b',
    'Gemma-3-4B': 'gemma-3-4b',
    'Gemma-3-27B': 'gemma-3-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('DEE') && r.includes('TSR')),
    );
    if (!t) throw new Error('urbanfeel: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 13) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /^(Human|Random)$/i.test(rawModel)) continue;
      const nums = r.slice(1, 13).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[11],
        metrics: {
          dee: v[0],
          cr: v[1],
          spm: v[2],
          tcr: v[3],
          fsi: v[4],
          pcr: v[5],
          tsr: v[6],
          scr: v[7],
          gp: v[8],
          lp: v[9],
          cp: v[10],
        },
      });
    }
    if (rows.length !== 20) throw new Error(`urbanfeel: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
