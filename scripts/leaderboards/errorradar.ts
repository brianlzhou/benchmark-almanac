import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1217.pdf';
const PAPER_URL = 'https://aclanthology.org/2026.findings-acl.1217/';

function mapModel(rawName: string, params: string): string {
  const base = cleanCell(rawName.replace(/\([^)]*\)/g, '')).trim();
  const p = params.trim();
  if (/^InternVL-?2$/i.test(base)) {
    if (p === '76B') return 'InternVL2-Llama3-76B';
    return `InternVL2-${p}`;
  }
  if (/^Phi-3-vision$/i.test(base)) return 'Phi-3-vision-128k-instruct';
  if (/^Yi-VL$/i.test(base)) return `Yi-VL-${p}`;
  if (/^DeepSeek-VL$/i.test(base)) return 'DeepSeek-VL-7B-Chat';
  if (/^LLaVA-v1\.6-Vicuna$/i.test(base)) return `LLaVA-v1.6-Vicuna-${p}`;
  if (/^MiniCPM-LLaMA3-V2\.5$/i.test(base)) return 'MiniCPM-Llama3-V 2.5';
  if (/^MiniCPM-V2\.6$/i.test(base)) return 'MiniCPM-V-2_6';
  if (/^Qwen-VL$/i.test(base)) return 'Qwen-VL-Chat';
  if (/^GLM-4v$/i.test(base)) return 'GLM-4V-9B';
  if (/^CogVLM2-LLaMA3$/i.test(base)) return 'CogVLM2-19B-Chat';
  if (/^LLaVA-NEXT$/i.test(base)) return `LLaVA-NeXT-${p}`;
  if (/^Qwen-VL-Max$/i.test(base)) return 'Qwen-VL-Max (Aug 2024 snapshot)';
  if (/^Claude-3-Haiku$/i.test(base)) return 'Claude 3 Haiku';
  if (/^Claude-3\.5-Sonnet$/i.test(base)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^Gemini-Pro-1\.5$/i.test(base)) return guardSnapshot('Gemini 1.5 Pro');
  if (/^GPT-4o-mini$/i.test(base)) return 'gpt-4o-mini-2024-07-18';
  if (/^GPT-4o$/i.test(base)) return 'gpt-4o-2024-08-06';
  return guardSnapshot(base);
}

interface CatRow {
  model: string;
  vals: [number, number, number, number, number];
}

function parseCatTable(sec: string): Map<string, CatRow['vals']> {
  const out = new Map<string, CatRow['vals']>();
  const rowRe = /^\s*(.+?)\s+(\d+B|-)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s*$/;
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(rowRe);
    if (!m) continue;
    const rawName = cleanCell(m[1]);
    if (isRefRow(rawName) || /^Human$/i.test(rawName)) continue;
    const model = mapModel(rawName, m[2]);
    const vals: CatRow['vals'] = [
      round(Number(m[3]) * 100, 1),
      round(Number(m[4]) * 100, 1),
      round(Number(m[5]) * 100, 1),
      round(Number(m[6]) * 100, 1),
      round(Number(m[7]) * 100, 1),
    ];
    out.set(model, vals);
  }
  return out;
}

export default {
  benchmark: 'errorradar',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ErrorRadar (ACL Anthology 2026.findings-acl.1217, Tables 4, 5, 6, and 7), licensed under CC BY 4.0.',
  parts: {
    visF1: { name: 'Visual Perception F1', group: 'Error Category', unit: '%', better: 'higher' },
    calF1: { name: 'Calculation F1', group: 'Error Category', unit: '%', better: 'higher' },
    reasF1: { name: 'Reasoning F1', group: 'Error Category', unit: '%', better: 'higher' },
    knowF1: { name: 'Knowledge F1', group: 'Error Category', unit: '%', better: 'higher' },
    misF1: { name: 'Misinterpretation F1', group: 'Error Category', unit: '%', better: 'higher' },
  },
  stats: {
    macroRecall: { name: 'Macro Recall', unit: '%', better: 'higher' },
    macroPrecision: { name: 'Macro Precision', unit: '%', better: 'higher' },
  },
  headline:
    'Macro-averaged error categorization F1 (%) across all five ErrorRadar categories (VIS, CAL, REAS, KNOW, MIS) from Appendix Table 6 of the Findings of ACL 2026 paper, converted from 0 to 1 fractions to percentages, with per-category F1 in parts and macro recall and precision (Tables 4 and 5) in stats. Higher is better. Human is excluded. Table 7 specifies exact Hugging Face checkpoints (including THUDM/glm-4v-9b and Qwen/Qwen-VL-Chat) plus gpt-4o-2024-08-06 and gpt-4o-mini-2024-07-18, while qwen-vl-max-0809 and undated Claude 3.5 Sonnet and Gemini 1.5 Pro stay separate from mismatched catalog snapshots.',
  aliases: {
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2-26B': 'internvl2-26b',
    'InternVL2-Llama3-76B': 'internvl2-llama3-76b',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'Yi-VL-6B': 'yi-vl-6b',
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'LLaVA-v1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b',
    'LLaVA-v1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'MiniCPM-Llama3-V 2.5': 'minicpm-llama3-v-2-5',
    'MiniCPM-V-2_6': 'minicpm-v-2-6',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'GLM-4V-9B': 'glm-4v-9b',
    'CogVLM2-19B-Chat': 'cogvlm2-llama3-chat-19b',
    'LLaVA-NeXT-72B': 'llava-next-72b',
    'Claude 3 Haiku': 'claude-3-haiku',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t4 = sliceBetween(text, /Multimodal Large Language Models\s+Parameters\s+VIS\s+CAL\s+REAS\s+KNOW\s+MIS/i, /Table 4:\s*Comparison of open-source/i, 5000);
    const afterT4 = text.slice(text.indexOf('Table 4:'));
    const t5 = sliceBetween(afterT4, /Multimodal Large Language Models\s+Parameters\s+VIS\s+CAL\s+REAS\s+KNOW\s+MIS/i, /Table 5:\s*Comparison of open-source/i, 5000);
    const afterT5 = afterT4.slice(afterT4.indexOf('Table 5:'));
    const t6 = sliceBetween(afterT5, /Multimodal Large Language Models\s+Parameters\s+VIS\s+CAL\s+REAS\s+KNOW\s+MIS/i, /Table 6:\s*Comparison of open-source/i, 5000);

    const recallMap = parseCatTable(t4);
    const precMap = parseCatTable(t5);
    const f1Map = parseCatTable(t6);

    if (f1Map.size !== 21 || recallMap.size !== 21 || precMap.size !== 21) {
      throw new Error(`errorradar: expected 21 models in Tables 4/5/6, got R=${recallMap.size} P=${precMap.size} F1=${f1Map.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, f1] of f1Map) {
      const rec = recallMap.get(model);
      const prec = precMap.get(model);
      if (!rec || !prec) throw new Error(`errorradar: missing recall/precision row for ${model}`);
      rows.push({
        model,
        score: round(f1.reduce((a, b) => a + b, 0) / 5, 2),
        metrics: {
          visF1: f1[0],
          calF1: f1[1],
          reasF1: f1[2],
          knowF1: f1[3],
          misF1: f1[4],
          macroRecall: round(rec.reduce((a, b) => a + b, 0) / 5, 2),
          macroPrecision: round(prec.reduce((a, b) => a + b, 0) / 5, 2),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
