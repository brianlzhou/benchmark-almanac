import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1198.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.1198/';

const DISTILL_MAP: Record<string, string> = {
  'Llama-3.1-8B†': 'DeepSeek-R1-Distill-Llama-8B',
  'Llama-3.3-70B-Instruct†': 'DeepSeek-R1-Distill-Llama-70B',
  'Qwen2.5-7B†': 'DeepSeek-R1-Distill-Qwen-7B',
  'Qwen2.5-14B†': 'DeepSeek-R1-Distill-Qwen-14B',
  'Qwen2.5-32B†': 'DeepSeek-R1-Distill-Qwen-32B',
};

function parseGroupedTable(sec: string, baseSuffix: boolean): LeaderboardRow[] {
  const byModel = new Map<string, Map<string, number[]>>();
  let currentModel = '';
  for (const line of sec.split(/\r?\n/)) {
    const mh = line.match(
      /^\s*((?:Llama-3\.[13]-(?:8|70)B|Qwen2\.5-(?:7|14|32|72)B)(?:-Instruct)?)\s*$/,
    );
    if (mh) {
      currentModel = baseSuffix ? `${mh[1]}-Base` : mh[1];
      continue;
    }
    const rm = line.match(/^\s*(ZS CoT|FS CoT|ZS|FS)\s+((?:\d+\.\d\s+){13}\d+\.\d)\s*$/);
    if (!rm || !currentModel) continue;
    const nums = rm[2].trim().split(/\s+/).map(Number);
    if (nums.length !== 14) continue;
    const stratMap = byModel.get(currentModel) ?? new Map<string, number[]>();
    stratMap.set(rm[1], nums);
    byModel.set(currentModel, stratMap);
  }

  const rows: LeaderboardRow[] = [];
  for (const [model, stratMap] of byModel.entries()) {
    const zsCot = stratMap.get('ZS CoT');
    if (!zsCot) continue;
    const metrics: Record<string, number> = {
      non_compound: zsCot[5],
      compound: zsCot[12],
      explicit: zsCot[0],
      implicit: zsCot[1],
      relative: zsCot[2],
      order: zsCot[3],
      duration: zsCot[4],
    };
    const zs = stratMap.get('ZS');
    const fs = stratMap.get('FS');
    const fsCot = stratMap.get('FS CoT');
    if (zs) metrics.zs_overall = zs[13];
    if (fs) metrics.fs_overall = fs[13];
    if (fsCot) metrics.fs_cot_overall = fsCot[13];
    rows.push({
      model,
      score: zsCot[13],
      metrics,
    });
  }
  return rows;
}

export default {
  benchmark: 'etrqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ETRQA (ACL Anthology 2025.findings-acl.1198, Tables 3, 4, and 12), licensed under CC BY 4.0.',
  headline:
    'Overall zero-shot CoT set-match accuracy (%) across all 18 evaluated models (the single setting shared across Table 3 instruction-tuned models, Table 4 DeepSeek-R1 distilled reasoning models, and Table 12 base models, kept separate from instruct checkpoints), with Non-Compound and Compound sub-scores as parts and ZS, FS, and FS CoT overall accuracies as stats.',
  parts: {
    non_compound: { name: 'Non-Compound Avg', unit: '%', better: 'higher' },
    compound: { name: 'Compound Avg', unit: '%', better: 'higher' },
    explicit: { name: 'Explicit', group: 'Non-Compound', unit: '%', better: 'higher' },
    implicit: { name: 'Implicit', group: 'Non-Compound', unit: '%', better: 'higher' },
    relative: { name: 'Relative', group: 'Non-Compound', unit: '%', better: 'higher' },
    order: { name: 'Order', group: 'Non-Compound', unit: '%', better: 'higher' },
    duration: { name: 'Duration', group: 'Non-Compound', unit: '%', better: 'higher' },
  },
  stats: {
    zs_overall: { name: 'Zero-Shot Direct Overall', unit: '%', better: 'higher' },
    fs_overall: { name: 'Few-Shot Direct Overall', unit: '%', better: 'higher' },
    fs_cot_overall: { name: 'Few-Shot CoT Overall', unit: '%', better: 'higher' },
  },
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3.1-70B-Base': 'llama-3-1-70b',
    'DeepSeek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'DeepSeek-R1-Distill-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(
      text,
      /Non-Compound\s+Compound[\s\S]{0,450}Llama-3\.1-8B-Instruct/i,
      /Table 3:\s*Experimental results of instruction-tuned models/i,
      6000,
    );
    const sec4 = sliceBetween(
      text,
      /Non-Compound\s+Compound[\s\S]{0,450}Llama-3\.1-8B†/i,
      /Table 4:\s*Experimental results of general reasoning enhanced/i,
      3000,
    );
    const sec12 = sliceBetween(
      text,
      /Llama-3\.1-8B\s*\n\s*ZS\s+21\.6/i,
      /Table 12:\s*Experimental results of base models/i,
      6000,
    );

    const instructRows = parseGroupedTable(sec3, false);
    const baseRows = parseGroupedTable(sec12, true);
    const distillRows: LeaderboardRow[] = [];

    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Llama-3\.1-8B†|Llama-3\.3-70B-Instruct†|Qwen2\.5-7B†|Qwen2\.5-14B†|Qwen2\.5-32B†)\s+((?:\d+\.\d\s+){13}\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      distillRows.push({
        model: DISTILL_MAP[m[1]],
        score: nums[13],
        metrics: {
          non_compound: nums[5],
          compound: nums[12],
          explicit: nums[0],
          implicit: nums[1],
          relative: nums[2],
          order: nums[3],
          duration: nums[4],
        },
      });
    }

    if (instructRows.length !== 7 || distillRows.length !== 5 || baseRows.length !== 6) {
      throw new Error(
        `etrqa: expected 7/5/6 models for Tables 3/4/12, got ${instructRows.length}/${distillRows.length}/${baseRows.length}`,
      );
    }
    return [...instructRows, ...distillRows, ...baseRows];
  },
} satisfies Leaderboard;
