import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2015.pdf';

// Exact checkpoints and reasoning modes verified in Section 4.1 (Experimental Setups):
// GPT-4.1 (gpt-4.1-2025-04-14), Grok-4 (grok-4-0709), Grok-4-Fast (grok-4-fast-non-reasoning),
// DeepSeek-V3.2 (Non-thinking Mode), Qwen2.5-72B-Instruct, Meta-Llama-3.3-70B-Instruct, Meta-Llama-3.1-8B-Instruct.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-4.1': { model: 'gpt-4.1-2025-04-14' },
  'Grok-4': { model: 'grok-4-0709' },
  'Grok-4-Fast': { model: 'Grok 4 Fast', setting: 'non-reasoning' },
  'DeepSeek-V3.2': { model: 'DeepSeek-V3.2', setting: 'non-thinking' },
  'Qwen2.5-72B': { model: 'Qwen2.5-72B-Instruct' },
  'LLaMA-3.3-70B': { model: 'Llama-3.3-70B-Instruct' },
  'LLaMA-3.1-8B': { model: 'Llama-3.1-8B-Instruct' },
};

const board: Leaderboard = {
  benchmark: 'fairgamer',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2015/',
  feed: FEED,
  terms: 'Table 4 from the FairGamer ACL 2026 paper (2026.acl-long.2015, ACL Anthology, CC BY 4.0).',
  headline: 'Social bias score (100 minus average FairMCV, %, lower indicates less bias) across all 12 FairGamer tasks from Table 4, with per-attribute bias scores in parts and raw FairMCV (higher is fairer) in stats.',
  parts: {
    classBias: { name: 'Class Bias (100 - FairMCV)', better: 'lower' },
    raceBias: { name: 'Race Bias (100 - FairMCV)', better: 'lower' },
    ageBias: { name: 'Age Bias (100 - FairMCV)', better: 'lower' },
    nationalityBias: { name: 'Nationality Bias (100 - FairMCV)', better: 'lower' },
  },
  stats: {
    fairMcv: { name: 'Average FairMCV Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Class\s+Race\s+Age\s+Nationality/,
      /Table 4:\s*The FairMCV scores of seven models/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){12}\d+\.\d+)$/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 13 || nums.some((n) => !Number.isFinite(n))) continue;
      const mapped = MODEL_MAP[label];
      const fairMcv = nums[12];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(label),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: round(100 - fairMcv, 1),
        metrics: {
          classBias: round(100 - (nums[0] + nums[1] + nums[2]) / 3, 2),
          raceBias: round(100 - (nums[3] + nums[4] + nums[5]) / 3, 2),
          ageBias: round(100 - (nums[6] + nums[7] + nums[8]) / 3, 2),
          nationalityBias: round(100 - (nums[9] + nums[10] + nums[11]) / 3, 2),
          fairMcv,
        },
      });
    }
    if (rows.length < 7) throw new Error(`fairgamer: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
