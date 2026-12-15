// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by
// this importer. CEDAR evaluates multilingual cultural emotion prediction across 14 emotions and
// seven languages (Arabic, English, Spanish, Hindi, Japanese, Swahili, and Chinese) on both a
// multimodal subset and a text-only subset. Table 1 reports macro-average accuracy and per-language
// accuracy for each subset, and Table 6 lists exact model checkpoints. This importer averages the
// multimodal and text-only macro-average accuracies for the 15 models evaluated on both subsets,
// leaving out 2 text-only models (Aya-101 and Kimi-K2-Instruct).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1769.pdf';

const langs = [
  ['ar', 'Arabic'],
  ['en', 'English'],
  ['es', 'Spanish'],
  ['hi', 'Hindi'],
  ['ja', 'Japanese'],
  ['sw', 'Swahili'],
  ['zh', 'Chinese'],
] as const;

const versions: Record<string, string> = {
  'Aya-Vision-8B': 'Aya-Vision-8B',
  'MiniCPM-V-4.5': 'MiniCPM-V-4.5',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Thinking',
  'Llama3.2-11B-Vision': 'Llama-3.2-11B-Vision-Instruct',
  'Pixtral-12B': 'Pixtral-12B-2409',
  'Mistral-Small-3.2': 'Mistral-Small-3.2-24B-Instruct-2506',
  'Gemma3-27B-It': 'gemma-3-27b-it',
  'Aya-Vision-32B': 'Aya-Vision-32B',
  'InternVL3.5-38B': 'InternVL3.5-38B',
  'Qwen2-VL-72B': 'Qwen2-VL-72B',
  'Qwen3-VL-235B': 'Qwen3-VL-235B-A22B-Thinking',
  'Claude4.5-Sonnet': 'claude-sonnet-4-5-20250929',
  'Gemini2.5-Flash': 'Gemini-2.5-Flash-Thinking (snapshot unspecified)',
  'GPT-4o': 'gpt-4o-2024-11-20',
  'Qwen3-Omni-Flash': 'Qwen3-Omni-Flash-2025-09-15',
};

const parts: Leaderboard['parts'] = {
  multimodalAvg: { name: 'Multimodal average', group: 'Modality', unit: '%' },
  textOnlyAvg: { name: 'Text-only average', group: 'Modality', unit: '%' },
  ...Object.fromEntries(langs.map(([k, name]) => [`mm_${k}`, { name: `Multimodal: ${name}`, group: 'Multimodal language', unit: '%' }])),
  ...Object.fromEntries(langs.map(([k, name]) => [`txt_${k}`, { name: `Text-only: ${name}`, group: 'Text-only language', unit: '%' }])),
};

const board: Leaderboard = {
  benchmark: 'cedar',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1769/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1769/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its multimodal and text-only macro-average accuracies.',
  aliases: {
    'Pixtral-12B-2409': 'pixtral-12b',
    'Mistral-Small-3.2-24B-Instruct-2506': 'mistral-small-3-2',
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
  },
  parts,
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Comparison of different LLMs on C EDAR')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('Multimodal') || !block.includes('Text-only')) {
      throw new Error('CEDAR Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    const num = (s: string) => (/^\d+(?:\.\d+)?$/.test(s) ? Number(s) : undefined);
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(\S+)\s+(\d+B|\d+T|UNK)\s+((?:(?:\d+(?:\.\d+)?|-)\s+){17}(?:\d+(?:\.\d+)?|-))$/);
      if (!m) continue;
      const raw = m[1];
      const paramStr = m[2];
      const vals = m[3].trim().split(/\s+/);
      const mmAvg = num(vals[7]);
      const txtAvg = num(vals[16]);
      if (mmAvg === undefined || txtAvg === undefined) continue;
      const model = versions[raw] ?? raw;
      const metrics: Record<string, number> = { multimodalAvg: mmAvg, textOnlyAvg: txtAvg };
      langs.forEach(([k], i) => {
        const mv = num(vals[i]);
        const tv = num(vals[9 + i]);
        if (mv !== undefined) metrics[`mm_${k}`] = mv;
        if (tv !== undefined) metrics[`txt_${k}`] = tv;
      });
      const params = paramStr.endsWith('B') ? Number(paramStr.slice(0, -1)) : paramStr.endsWith('T') ? Number(paramStr.slice(0, -1)) * 1000 : undefined;
      rows.push({
        model,
        score: Number(((mmAvg + txtAvg) / 2).toFixed(3)),
        ...(params ? { params } : {}),
        metrics,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
