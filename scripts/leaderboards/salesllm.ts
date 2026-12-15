import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.974.pdf';

const MODEL_MAP: Record<string, string> = {
  'Doubao-1.5-pro-32k': 'Doubao-1.5-pro',
  'DeepSeek-Chat (V3.1)': 'DeepSeek-V3.1',
  'Gemini-3-pro': 'Gemini 3 Pro',
  'Gemini-3-flash': 'Gemini 3 Flash',
  'GPT-5-nano': 'GPT-5 nano',
};

const board: Leaderboard = {
  benchmark: 'salesllm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.974/',
  feed: FEED,
  terms: 'Table 3 from the SalesLLM EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports Chinese and English CustomerLM scores separately without a combined average, so this is their plain mean under the CustomerLM simulator.',
  parts: {
    zh: 'Chinese (CustomerLM)',
    en: 'English (CustomerLM)',
  },
  stats: {
    gpt4oUserZh: { name: 'Chinese (GPT-4o User Simulator)', unit: 'score', better: 'higher' },
    gpt4oUserEn: { name: 'English (GPT-4o User Simulator)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Assistant Model\s+ZH\s+EN\s+ZH\s+EN/, /Human Group/, 4000);

    const rows: LeaderboardRow[] = [];
    const lines = sec.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const left = lines[i].slice(0, 58);
      // Case 1: all 4 numbers on one line
      let m = left.match(
        /^\s*(.+?)\s+(\d+\.\d+)†?\s+(\d+\.\d+)†?\s+(\d+\.\d+)†?\s+(\d+\.\d+)†?\s*$/,
      );
      let rawModel = '';
      let nums: number[] = [];
      if (m) {
        rawModel = cleanCell(m[1]);
        nums = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
      } else {
        // Case 2: 4th number wrapped onto the next line (Doubao-1.5-pro-32k)
        const m3 = left.match(/^\s*(.+?)\s+(\d+\.\d+)†?\s+(\d+\.\d+)†?\s+(\d+\.\d+)\s*†?\s*$/);
        if (m3 && i + 1 < lines.length) {
          const nextLeft = lines[i + 1].slice(0, 58);
          const m4 = nextLeft.match(/^\s*(\d+\.\d+)†?\s*$/);
          if (m4) {
            rawModel = cleanCell(m3[1]);
            nums = [Number(m3[2]), Number(m3[3]), Number(m3[4]), Number(m4[1])];
            i++;
          }
        }
      }
      if (!rawModel || nums.length !== 4 || isRefRow(rawModel)) continue;
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: round((nums[2] + nums[3]) / 2, 3),
        metrics: {
          zh: nums[2],
          en: nums[3],
          gpt4oUserZh: nums[0],
          gpt4oUserEn: nums[1],
        },
      });
    }
    return rows;
  },
};

export default board;
