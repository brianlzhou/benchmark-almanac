import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-eacl.109.pdf';

// Exact model checkpoints verified in Section 5.3.1 (Experimental Setup):
// Deepseek-V3 -> Deepseek-V3-0324, Kimi-K2 -> Kimi-K2-0905,
// Qwen3 -> Qwen3-Next-80B-A3B-Instruct, Qwen3-Thinking -> Qwen3-Next-80B-A3B (Thinking),
// GPT-5 -> GPT-5 (reasoning: none), GPT-5-Medium -> GPT-5 (reasoning: medium).
// Deepseek-R1, Gemini-2.0-Flash, and Gemini-2.5-Flash lack snapshot dates and remain guarded.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Qwen3': { model: 'Qwen3-Next-80B-A3B-Instruct' },
  'Qwen3-Thinking': { model: 'Qwen3-Next-80B-A3B', setting: 'thinking' },
  'Deepseek-V3': { model: 'DeepSeek-V3-0324' },
  'Kimi-K2': { model: 'Kimi K2-Instruct-0905' },
  'Kimi-K2-Thinking': { model: 'Kimi K2 Thinking' },
  'GPT-5': { model: 'GPT-5', setting: 'none' },
  'GPT-5-Medium': { model: 'GPT-5', setting: 'medium' },
  'Gemini-2.5-Flash': { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'thinking' },
};

const board: Leaderboard = {
  benchmark: 'medal-dialogue',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.109/',
  feed: FEED,
  terms: 'Table 6 from the MEDAL Findings of EACL 2026 paper (2026.findings-eacl.109, ACL Anthology, CC BY 4.0).',
  headline: 'Spearman correlation with human overall dialogue quality ratings on the full MEDAL benchmark from Table 6, with Pearson correlation in stats.',
  stats: {
    pearson: { name: 'Pearson Correlation', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Pearson\s+Spearman/, /Table 6:\s*Numeric overall quality correlation/, 2500);
    const parsed = parsePdfRows(sec, { minNums: 2, maxNums: 2 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const label = cleanCell(r.label);
      if (!label || isRefRow(label)) continue;
      const [pearson, spearman] = r.nums;
      if (!Number.isFinite(pearson) || !Number.isFinite(spearman)) continue;
      const mapped = MODEL_MAP[label];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(label),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: spearman,
        metrics: { pearson },
      });
    }
    if (rows.length < 12) throw new Error(`medal-dialogue: expected 12 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
