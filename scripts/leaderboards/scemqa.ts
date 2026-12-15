import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-short.11.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-short.11/';

const MC_COUNT = 845;
const FR_COUNT = 200;
const TOTAL_COUNT = MC_COUNT + FR_COUNT;

function mapOpenModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^InstructBLIP-7B$/i.test(s)) return 'InstructBLIP-Vicuna-7B';
  if (/^InstructBLIP-13B$/i.test(s)) return 'InstructBLIP-Vicuna-13B';
  if (/^LLaVA1\.5-7B$/i.test(s)) return 'LLaVA-v1.5-7B';
  if (/^LLaVA1\.5-13B$/i.test(s)) return 'LLaVA-v1.5-13B';
  if (/^Deepseek-VL-Chat-7B$/i.test(s)) return 'DeepSeek-VL-7B-Chat';
  if (/^InternLM-XComposer2-7B$/i.test(s)) return 'InternLM-XComposer2-VL-7B';
  if (/^Qwen-VL-chat$/i.test(s)) return 'Qwen-VL-Chat';
  return s;
}

export default {
  benchmark: 'scemqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SceMQA (ACL Anthology 2024.acl-short.11, Table 3), licensed under CC BY 4.0.',
  parts: {
    mcOverall: { name: 'Multiple Choice Overall', group: 'Format', unit: '%', better: 'higher' },
    frOverall: { name: 'Free Response Overall', group: 'Format', unit: '%', better: 'higher' },
    mcMath: { name: 'MC Math', group: 'Multiple Choice', unit: '%', better: 'higher' },
    mcPhysics: { name: 'MC Physics', group: 'Multiple Choice', unit: '%', better: 'higher' },
    mcChemistry: { name: 'MC Chemistry', group: 'Multiple Choice', unit: '%', better: 'higher' },
    mcBiology: { name: 'MC Biology', group: 'Multiple Choice', unit: '%', better: 'higher' },
    frMath: { name: 'FR Math', group: 'Free Response', unit: '%', better: 'higher' },
    frPhysics: { name: 'FR Physics', group: 'Free Response', unit: '%', better: 'higher' },
    frChemistry: { name: 'FR Chemistry', group: 'Free Response', unit: '%', better: 'higher' },
    frBiology: { name: 'FR Biology', group: 'Free Response', unit: '%', better: 'higher' },
  },
  headline:
    'Overall exact-match accuracy (%) across all 1,045 SceMQA problems, weighted from Table 3 Multiple Choice (845 questions) and Free Response (200 questions) overall accuracies per Table 2 of the ACL 2024 paper, with per-format and per-subject accuracies in parts. Higher is better. Text-only blind control rows are excluded, and Gemini Pro multimodal settings map to Gemini 1.0 Pro Vision.',
  aliases: {
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'InstructBLIP-Vicuna-13B': 'instructblip-vicuna-13b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'Yi-VL-6B': 'yi-vl-6b',
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'InternLM-XComposer2-VL-7B': 'internlm-xcomposer2-vl-7b',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'GPT-4V': 'gpt-4v',
    'Gemini 1.0 Pro Vision': 'gemini-1-0-pro-vision',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Open-sourced models/i, /Table 3:\s*Accuracy of examining/i, 5000);

    const rows: LeaderboardRow[] = [];
    const closedRaw: Array<{ prefixModel?: string; setting: string; score: number; metrics: Record<string, number> }> = [];
    let inClosed = false;

    const numBlock = /((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      if (/Close-sourced models/i.test(line)) {
        inClosed = true;
        continue;
      }
      const nm = line.match(numBlock);
      if (!nm) continue;
      const prefix = cleanCell(line.slice(0, nm.index));
      const nums = nm[1].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;

      const score = round((MC_COUNT * nums[4] + FR_COUNT * nums[9]) / TOTAL_COUNT, 2);
      const metrics = {
        mcMath: nums[0],
        mcPhysics: nums[1],
        mcChemistry: nums[2],
        mcBiology: nums[3],
        mcOverall: nums[4],
        frMath: nums[5],
        frPhysics: nums[6],
        frChemistry: nums[7],
        frBiology: nums[8],
        frOverall: nums[9],
      };

      if (!inClosed) {
        if (!prefix) continue;
        rows.push({
          model: mapOpenModel(prefix),
          setting: 'Zero-shot',
          score,
          metrics,
        });
      } else {
        const sm = prefix.match(/^(?:(Google Bard|Gemini Pro|GPT4-V)\s+)?(Text-only|Few-shot|Zero-shot)$/i);
        if (!sm) continue;
        closedRaw.push({ prefixModel: sm[1], setting: sm[2], score, metrics });
      }
    }

    // Resolve vertically centered LaTeX multirow labels (model name sits on the middle Few-shot line)
    for (let i = 0; i < closedRaw.length; i++) {
      const cur = closedRaw[i];
      let rawModel = cur.prefixModel;
      if (!rawModel && /^Text-only$/i.test(cur.setting) && closedRaw[i + 1]?.prefixModel) {
        rawModel = closedRaw[i + 1].prefixModel;
      } else if (!rawModel && /^Zero-shot$/i.test(cur.setting) && closedRaw[i - 1]?.prefixModel) {
        rawModel = closedRaw[i - 1].prefixModel;
      }
      if (!rawModel) throw new Error(`scemqa: could not resolve closed-source model for row ${i} (${cur.setting})`);
      if (/^Text-only$/i.test(cur.setting)) continue;
      let model = rawModel;
      if (/^GPT4-V$/i.test(rawModel)) {
        model = 'GPT-4V';
      } else if (/^Gemini Pro$/i.test(rawModel)) {
        model = 'Gemini 1.0 Pro Vision';
      }
      rows.push({
        model,
        setting: cur.setting,
        score: cur.score,
        metrics: cur.metrics,
      });
    }

    if (rows.length !== 14) {
      throw new Error(`scemqa: expected 14 multimodal rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
