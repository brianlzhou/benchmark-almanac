import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2149.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemma 3 4B': 'Gemma 3 4B',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Phi-4 Mini': 'Phi-4 Mini',
  'Qwen 3 4B': 'Qwen3-4B',
  'Mistral 7B v0.2': 'Mistral-7B-Instruct-v0.2',
  'Llama 2 7B': 'Llama-2-7B-Chat',
  'Gemma 3 1B': 'Gemma 3 1B',
  'Olmo 3 7B': 'Olmo-3-7B-Instruct',
  'DS-R1 Qwen 7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'OLMo 2 7B': 'OLMo-2-1124-7B-Instruct',
  'GPT-OSS 20B': 'gpt-oss-20b',
  'Qwen 3 14B': 'Qwen3-14B',
  'Qwen3 0.6B': 'Qwen3-0.6B',
};

const board: Leaderboard = {
  benchmark: 'multitempbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2149/',
  feed: FEED,
  terms: 'Table 3 from the MultiTempBench Findings of EMNLP 2026 paper (2026.findings-emnlp.2149, ACL Anthology, CC BY 4.0).',
  parts: {
    arabic: { name: 'Arabic', group: 'Language', unit: '%' },
    chinese: { name: 'Chinese', group: 'Language', unit: '%' },
    english: { name: 'English', group: 'Language', unit: '%' },
    german: { name: 'German', group: 'Language', unit: '%' },
    hausa: { name: 'Hausa', group: 'Language', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Accuracy by Language \(%\)/, /Table 3:\s*Multilingual Temporal Reasoning/, 5000);
    const rows: LeaderboardRow[] = [];

    // Extract right-column portion (past col 62) where Table 3 sits beside left-column prose.
    const rightLines = sec.split(/\r?\n/).map((l) => l.slice(62).trim()).filter(Boolean);
    const pendingNames: string[] = [];
    const pendingNums: number[] = [];

    const pushRow = (raw: string, nums: number[]) => {
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(nums[5], 1),
        metrics: {
          arabic: round(nums[0], 1),
          chinese: round(nums[1], 1),
          english: round(nums[2], 1),
          german: round(nums[3], 1),
          hausa: round(nums[4], 1),
        },
      });
    };

    for (const r of rightLines) {
      if (/^(?:Accuracy by Language|Model\b|Proprietary Models|Open-Weights Models|Table 3:)/i.test(r)) continue;
      const mFull = r.match(/^([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (mFull) {
        if (pendingNames.length === 2 && pendingNums.length === 12) {
          pushRow(pendingNames[0], [pendingNums[0], pendingNums[2], pendingNums[4], pendingNums[6], pendingNums[8], pendingNums[10]]);
          pushRow(pendingNames[1], [pendingNums[1], pendingNums[3], pendingNums[5], pendingNums[7], pendingNums[9], pendingNums[11]]);
          pendingNames.length = 0;
          pendingNums.length = 0;
        }
        pushRow(cleanCell(mFull[1]), mFull.slice(2, 8).map(Number));
        continue;
      }
      if (/^\d+\.\d+$/.test(r)) {
        pendingNums.push(Number(r));
        continue;
      }
      if (/^(?:Phi-4 Mini|Qwen 3 4B)$/.test(r)) {
        pendingNames.push(r);
      }
    }

    if (rows.length < 14) throw new Error(`multitempbench: expected 14 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
