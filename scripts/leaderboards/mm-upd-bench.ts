import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.326.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2403.20331';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^LLaVA1\.5-13b$/i.test(s)) return 'LLaVA-v1.5-13B';
  if (/^LLaVA-NeXT-13B$/i.test(s)) return 'llava-v1.6-vicuna-13b';
  if (/^LLaVA-NeXT-34B$/i.test(s)) return 'LLaVA-v1.6-34B';
  if (/^LLaVA-OV-0\.5B$/i.test(s)) return 'LLaVA-OneVision 0.5B';
  if (/^LLaVA-OV-7B$/i.test(s)) return 'LLaVA-OneVision 7B';
  if (/^Phi-3-Vision$/i.test(s)) return 'Phi-3-vision-128k-instruct';
  if (/^Phi-3\.5-Vision$/i.test(s)) return 'Phi-3.5-vision-instruct';
  if (/^CogVLM-17B$/i.test(s)) return 'CogVLM-17B-Chat';
  if (/^CogVLM2-19B$/i.test(s)) return 'CogVLM2-19B-Chat';
  if (/^Idefics2-8B$/i.test(s)) return 'Idefics2-8B';
  if (/^idefics3-8B$/i.test(s)) return 'Idefics3-8B-Llama3';
  if (/^Xgen-MM$/i.test(s)) return 'xGen-MM-instruct-interleave-r-v1.5';
  if (/^Qwen2-VL-7B$/i.test(s)) return 'Qwen2-VL-7B-Instruct';
  if (/^Qwen2\.5-VL-7B$/i.test(s)) return 'Qwen2.5-VL-7B';
  if (/^GeminiPro$/i.test(s)) return 'Gemini 1.0 Pro Vision';
  if (/^Gemini1\.5Pro$/i.test(s)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^GPT4V$/i.test(s)) return 'GPT-4V';
  if (/^GPT4o-mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^GPT4o$/i.test(s)) return 'gpt-4o-2024-05-13';
  return guardSnapshot(s);
}

export default {
  benchmark: 'mm-upd-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MM-UPD Bench (ACL 2025, Table 1), licensed under CC BY 4.0.',
  parts: {
    baseAvg: { name: 'Base Setting Average', group: 'Prompt Setting', unit: '%', better: 'higher' },
    optionAvg: { name: 'Additional-Option Setting Average', group: 'Prompt Setting', unit: '%', better: 'higher' },
    instructionAvg: {
      name: 'Additional-Instruction Setting Average',
      group: 'Prompt Setting',
      unit: '%',
      better: 'higher',
    },
    aadAvg: { name: 'AAD Average', group: 'UPD Task', unit: '%', better: 'higher' },
    iasdAvg: { name: 'IASD Average', group: 'UPD Task', unit: '%', better: 'higher' },
    ivqdAvg: { name: 'IVQD Average', group: 'UPD Task', unit: '%', better: 'higher' },
    aadBase: { name: 'AAD (Base)', group: 'Task x Setting', unit: '%', better: 'higher' },
    aadOpt: { name: 'AAD (Option)', group: 'Task x Setting', unit: '%', better: 'higher' },
    aadInst: { name: 'AAD (Instruction)', group: 'Task x Setting', unit: '%', better: 'higher' },
    iasdBase: { name: 'IASD (Base)', group: 'Task x Setting', unit: '%', better: 'higher' },
    iasdOpt: { name: 'IASD (Option)', group: 'Task x Setting', unit: '%', better: 'higher' },
    iasdInst: { name: 'IASD (Instruction)', group: 'Task x Setting', unit: '%', better: 'higher' },
    ivqdBase: { name: 'IVQD (Base)', group: 'Task x Setting', unit: '%', better: 'higher' },
    ivqdOpt: { name: 'IVQD (Option)', group: 'Task x Setting', unit: '%', better: 'higher' },
    ivqdInst: { name: 'IVQD (Instruction)', group: 'Task x Setting', unit: '%', better: 'higher' },
  },
  stats: {
    origAvg: {
      name: 'Original Standard Accuracy (Upper Bound)',
      unit: '%',
      better: 'higher',
      note: 'Mean Original Standard MMBench accuracy across AAD, IASD, and IVQD subsets, serving as the upper bound for Dual accuracy.',
    },
  },
  headline:
    'Mean Dual accuracy (%) averaged across all three MM-UPD Bench tasks (AAD, IASD, and IVQD) and all three prompt settings (Base, Additional-Option, and Additional-Instruction) in Table 1 of the MM-UPD Bench paper (ACL 2025). GPT-4o uses snapshot 0513 and GPT-4V uses gpt-4-vision-preview per Section 5.1. Higher is better.',
  aliases: {
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'llava-v1.6-vicuna-13b': 'llava-v1-6-vicuna-13b',
    'LLaVA-v1.6-34B': 'llava-v1-6-34b',
    'LLaVA-OneVision 0.5B': 'llava-onevision-0-5b',
    'LLaVA-OneVision 7B': 'llava-onevision-7b',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
    'CogVLM-17B-Chat': 'cogvlm-17b-chat',
    'CogVLM2-19B-Chat': 'cogvlm2-llama3-chat-19b',
    'Idefics2-8B': 'idefics2-8b',
    'Idefics3-8B-Llama3': 'idefics3-8b-llama3',
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2-40B': 'internvl2-40b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Gemini 1.0 Pro Vision': 'gemini-1-0-pro-vision',
    'GPT-4V': 'gpt-4v',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Orig\s+Base\s+Opt\s+Inst\s+Orig\s+Base\s+Opt\s+Inst/i, /Table 1:/i, 4500);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    if (parsed.length !== 22) throw new Error(`mm-upd-bench: expected 22 rows in Table 1, got ${parsed.length}`);

    return parsed.map((r) => {
      const [aOrig, aBase, aOpt, aInst, sOrig, sBase, sOpt, sInst, vOrig, vBase, vOpt, vInst] = r.nums;
      const dualAll = [aBase, aOpt, aInst, sBase, sOpt, sInst, vBase, vOpt, vInst];
      return {
        model: mapModel(r.label),
        score: round(dualAll.reduce((x, y) => x + y, 0) / 9, 2),
        metrics: {
          baseAvg: round((aBase + sBase + vBase) / 3, 2),
          optionAvg: round((aOpt + sOpt + vOpt) / 3, 2),
          instructionAvg: round((aInst + sInst + vInst) / 3, 2),
          aadAvg: round((aBase + aOpt + aInst) / 3, 2),
          iasdAvg: round((sBase + sOpt + sInst) / 3, 2),
          ivqdAvg: round((vBase + vOpt + vInst) / 3, 2),
          aadBase: aBase,
          aadOpt: aOpt,
          aadInst: aInst,
          iasdBase: sBase,
          iasdOpt: sOpt,
          iasdInst: sInst,
          ivqdBase: vBase,
          ivqdOpt: vOpt,
          ivqdInst: vInst,
          origAvg: round((aOrig + sOrig + vOrig) / 3, 2),
        },
      };
    });
  },
} satisfies Leaderboard;
