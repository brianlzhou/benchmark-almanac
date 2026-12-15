import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1888.pdf';

const MODEL_MAP: Record<string, string> = {
  'GEMINI-3-PRO-PREVIEW': 'Gemini 3 Pro',
  'GEMINI1.5-PRO': 'Gemini 1.5 Pro (snapshot unspecified)',
  'GPT-4O': 'GPT-4o (snapshot unspecified)',
  'DEEPSEEK-V4-PRO': 'DeepSeek-V4-Pro',
  'DEEPSEEK-V3-0324': 'DeepSeek-V3-0324',
  'LLAMA-3.3-70B-INSTRUCT': 'Llama-3.3-70B-Instruct',
  'MISTRAL-LARGE-2411': 'Mistral Large 2 (Nov 2024)',
  'QWEN2.5-3B-INSTRUCT': 'Qwen2.5-3B-Instruct',
  'QWEN2.5-7B-INSTRUCT': 'Qwen2.5-7B-Instruct',
  'QWEN2.5-14B-INSTRUCT': 'Qwen2.5-14B-Instruct',
  'QWEN2.5-32B-INSTRUCT': 'Qwen2.5-32B-Instruct',
  'QWEN2.5-3B-INS-SFT': 'Qwen2.5-3B-Instruct-SFT',
  'QWEN2.5-7B-INS-SFT': 'Qwen2.5-7B-Instruct-SFT',
  'QWEN2.5-14B-INS-SFT': 'Qwen2.5-14B-Instruct-SFT',
  'QWEN2.5-32B-INS-SFT': 'Qwen2.5-32B-Instruct-SFT',
  'QWEN2.5-7B-INS-LORA': 'Qwen2.5-7B-Instruct-LoRA',
  'QWEN2.5-32B-INS-LORA': 'Qwen2.5-32B-Instruct-LoRA',
};

const board: Leaderboard = {
  benchmark: 'factguard-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1888/',
  feed: FEED,
  terms: 'Table 4 from the FactGuard-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall LLM-as-a-Judge accuracy across English and Chinese answerable, lack-of-evidence, and misleading-evidence queries.',
  aliases: {
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  parts: {
    enAns: { name: 'Answerable', group: 'English' },
    enLack: { name: 'Lack of Evidence', group: 'English' },
    enMis: { name: 'Misleading Evidence', group: 'English' },
    zhAns: { name: 'Answerable', group: 'Chinese' },
    zhLack: { name: 'Lack of Evidence', group: 'Chinese' },
    zhMis: { name: 'Misleading Evidence', group: 'Chinese' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Proprietary & Open-Source Models/,
      /Table 4:\s*Comprehensive results on the FACT/,
      5000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}((?:\d+(?:\.\d+)?(?:[↑↓]\d+(?:\.\d+)?)?\s+){6}\d+(?:\.\d+)?(?:[↑↓]\d+(?:\.\d+)?)?)\s*$/,
      );
      if (!m) continue;
      const compact = cleanCell(m[1]).replace(/\s+/g, '').toUpperCase();
      if (!compact || isRefRow(compact)) continue;
      const vals = m[2].trim().split(/\s+/).map((tok) => Number(tok.split(/[↑↓]/)[0]));
      if (vals.length !== 7) continue;
      const model = MODEL_MAP[compact] ?? guardSnapshot(cleanCell(m[1]));
      rows.push({
        model,
        score: vals[0],
        metrics: {
          enAns: vals[1],
          enLack: vals[2],
          enMis: vals[3],
          zhAns: vals[4],
          zhLack: vals[5],
          zhMis: vals[6],
        },
      });
    }
    return rows;
  },
};

export default board;
