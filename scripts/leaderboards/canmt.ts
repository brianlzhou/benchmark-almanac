import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1367.pdf';

// GPT-4, GPT-4o, Gemini-2.5-Flash-Lite, and DeepSeek-R1 omit snapshot dates and remain guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'Grok-4.1': 'Grok 4.1',
  'LLaMA-3-8B-Instruct-262k': 'Llama-3-8B-Instruct-262k',
  'LLaMA-3.3-70B-Instruct': 'Llama-3.3-70B-Instruct',
  'Mixtral-8x7B-Instruct-v0.1': 'Mixtral-8x7B-Instruct-v0.1',
};

const board: Leaderboard = {
  benchmark: 'canmt',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1367/',
  feed: FEED,
  terms: 'Table 4 from the CanMT ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall culture-aware novel translation quality score (Avg across all 12 language directions, Table 4, non-reasoning variants for Qwen3 and Seed-X), with key language-pair scores in parts.',
  notModels: /^(?:Google|Youdao) Translate$/i,
  parts: {
    enEs: { name: 'En->Es', unit: 'score' },
    enJa: { name: 'En->Ja', unit: 'score' },
    enZh: { name: 'En->Zh', unit: 'score' },
    esEn: { name: 'Es->En', unit: 'score' },
    esZh: { name: 'Es->Zh', unit: 'score' },
    jaEn: { name: 'Ja->En', unit: 'score' },
    jaZh: { name: 'Ja->Zh', unit: 'score' },
    ruZh: { name: 'Ru->Zh', unit: 'score' },
    zhEn: { name: 'Zh->En', unit: 'score' },
    zhEs: { name: 'Zh->Es', unit: 'score' },
    zhJa: { name: 'Zh->Ja', unit: 'score' },
    zhRu: { name: 'Zh->Ru', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+En→Es\s+En→Ja\s+En→Zh/, /Table 4:\s*Overall translation performance/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}((?:\d+\.\d+\s+){12}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13) continue;
      const isQwen3NonThink = /^Qwen3-|^Seed-X-/i.test(raw);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        ...(isQwen3NonThink ? { setting: 'Non-thinking' } : {}),
        score: nums[12],
        metrics: {
          enEs: nums[0],
          enJa: nums[1],
          enZh: nums[2],
          esEn: nums[3],
          esZh: nums[4],
          jaEn: nums[5],
          jaZh: nums[6],
          ruZh: nums[7],
          zhEn: nums[8],
          zhEs: nums[9],
          zhJa: nums[10],
          zhRu: nums[11],
        },
      });
    }
    if (rows.length < 20) throw new Error(`CanMT Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
