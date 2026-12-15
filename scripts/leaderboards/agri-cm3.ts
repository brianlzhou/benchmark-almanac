import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.576.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.576/';

const ALIASES: Record<string, string> = {
  'LLaVA-1.6-13B': 'llava-v1-6-vicuna-13b',
  'Cambrian-8B': 'cambrian-1-8b',
  'LLaVA-1.5-7B': 'llava-v1-5-7b',
  'Deepseek-vl2-tiny': 'deepseek-vl2-tiny',
  'LLaVA-1.5-13B': 'llava-v1-5-13b',
  'Cambrian-13B': 'cambrian-1-13b',
  'InternVL-2-1B': 'internvl2-1b',
  'Deepseek-VL2-small': 'deepseek-vl2-small',
  'InternVL-2.5-1B': 'internvl2-5-1b',
  'LLaVA-1.6-7B': 'llava-v1-6-mistral-7b',
  'Phi-3.5-Vision': 'phi-3-5-vision-instruct',
  'Deepseek-VL2': 'deepseek-vl2',
  'InternVL-2-2B': 'internvl2-2b',
  'Qwen-VL': 'qwen-vl-chat',
  'MiniCPM-V2.5': 'minicpm-llama3-v-2-5',
  'InternVL-2-4B': 'internvl2-4b',
  'Yi-VL-6B': 'yi-vl-6b',
  'Yi-VL-34B': 'yi-vl-34b',
  'InternVL-2.5-2B': 'internvl2-5-2b',
  CogVLM2: 'cogvlm2-llama3-chat-19b',
  'Cambrian-34B': 'cambrian-1-34b',
  'MiniCPM-o-2.6': 'minicpm-o-2-6',
  'InternVL-2-8B': 'internvl2-8b',
  'InternVL-2.5-4B': 'internvl2-5-4b',
  'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
  'MiniCPM-V2.6': 'minicpm-v-2-6',
  'GLM4V-9B': 'glm-4v-9b',
  'LLaVA-1.6-34B': 'llava-v1-6-34b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'LLaVA-OneVision-7B': 'llava-onevision-7b',
  'Molmo-7B': 'molmo-7b-d',
  'InternVL-2.5-8B': 'internvl2-5-8b',
  'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
  'InternVL-2-26B': 'internvl2-26b',
  'InternVL-2.5-26B': 'internvl2-5-26b',
  'Molmo-72B': 'molmo-72b',
  'LLaVA-OneVision-72B': 'llava-onevision-72b',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  'InternVL-2.5-38B': 'internvl2-5-38b',
  'InternVL-2.5-78B': 'internvl2-5-78b',
};

export default {
  benchmark: 'agri-cm3',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Agri-CM3 (ACL Anthology 2025.acl-long.576, Table 10), licensed under CC BY 4.0.',
  headline:
    'Zero-shot Test Total multiple-choice accuracy (%) across all 48 MLLMs (text + image) from Table 10 of the Agri-CM3 paper, with all nine Disease and Pest compositional reasoning subtasks as parts (the 5 text-only LLM blind control rows are excluded). Table 7 provides exact Hugging Face checkpoints for open models, while undated proprietary API models are guarded.',
  parts: {
    val_total: { name: 'Validation Total', unit: '%', better: 'higher' },
    disease_p: { name: 'Disease P', group: 'Disease', unit: '%', better: 'higher' },
    disease_m: { name: 'Disease M', group: 'Disease', unit: '%', better: 'higher' },
    disease_pm: { name: 'Disease P-M', group: 'Disease', unit: '%', better: 'higher' },
    disease_k: { name: 'Disease K', group: 'Disease', unit: '%', better: 'higher' },
    disease_mk: { name: 'Disease M-K', group: 'Disease', unit: '%', better: 'higher' },
    disease_pmk: { name: 'Disease P-M-K', group: 'Disease', unit: '%', better: 'higher' },
    pest_p: { name: 'Pest P', group: 'Pest', unit: '%', better: 'higher' },
    pest_k: { name: 'Pest K', group: 'Pest', unit: '%', better: 'higher' },
    pest_pk: { name: 'Pest P-K', group: 'Pest', unit: '%', better: 'higher' },
  },
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Figure 15:\s*The word frequency information/i,
      /Table 10:\s*The zero-shot result of 45 MLLMs and 5 LLMs/i,
      15000,
    );
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      // Stop before the 5 text-only LLM blind control rows
      if (/Large Language Models\s*\(LLMs\):\s*Only Text as Input/i.test(line)) break;
      if (/Random Choice|Expert Performance|Multi-Modal Large Language Model/i.test(line)) continue;
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\-_ ]+?)\s*\([^)]+\)\s+((?:\d+(?:\.\d+)?\s+){10}\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const model = guardSnapshot(rawName);
      rows.push({
        model,
        score: nums[1],
        metrics: {
          val_total: nums[0],
          disease_p: nums[2],
          disease_m: nums[3],
          disease_pm: nums[4],
          disease_k: nums[5],
          disease_mk: nums[6],
          disease_pmk: nums[7],
          pest_p: nums[8],
          pest_k: nums[9],
          pest_pk: nums[10],
        },
      });
    }

    if (rows.length !== 48) {
      throw new Error(`agri-cm3: expected 48 MLLM rows in Table 10, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
