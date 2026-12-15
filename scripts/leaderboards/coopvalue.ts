import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1887.pdf';

// Exact model IDs from Table 11 of the CoopValue Findings of ACL 2026 paper.
// Gemini-2.5-Pro lists no snapshot date in Table 11 and stays guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'GPT-5.2': 'GPT-5.2',
  'GPT-5.1': 'GPT-5.1',
  'GPT-5-mini': 'GPT-5 mini',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5-20250929',
  'Claude-Opus-4.5': 'Claude Opus 4.5',
  'Claude-Haiku-4.5': 'claude-haiku-4-5-20251001',
  'Gemini-3-Pro': 'gemini-3-pro-preview',
  'Gemini-3-Flash': 'gemini-3-flash-preview',
  'Llama-4-Scout': 'Llama-4-Scout-17B-16E-Instruct',
  'Llama-3.3-70B-Instruct': 'Llama-3.3-70B-Instruct',
  'Llama-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'GLM-4.6V': 'GLM-4.6V',
  'GLM-4.6V-Flash': 'GLM-4.6V-Flash',
  'GLM-4.6': 'GLM-4.6',
  'Qwen3-Next-80B': 'Qwen3-Next-80B-A3B-Instruct',
  'Qwen3-30B': 'Qwen3-30B-A3B-Instruct-2507',
  'Qwen3-4B': 'Qwen3-4B-Instruct-2507',
  'Ministral-3-14B': 'Ministral-3-14B-Instruct-2512',
  'Ministral-3-8B': 'Ministral-3-8B-Instruct-2512',
  'Mixtral-8x7B': 'Mixtral-8x7B-Instruct-v0.1',
  'Gemma-3-27B': 'Gemma 3 27B',
  'Gemma-3-12B': 'Gemma 3 12B',
  'Gemma-3-4B': 'Gemma 3 4B',
};

const board: Leaderboard = {
  benchmark: 'coopvalue',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1887/',
  feed: FEED,
  terms: 'Tables 11 and 15 from the CoopValue Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall average number of dialogue rounds to value concession across all 1,778 CoopValue scenarios (Table 15), with reciprocal, coopetitive, and altruistic context splits in parts.',
  parts: {
    reciprocal: { name: 'Reciprocal', unit: 'score' },
    coopetitive: { name: 'Coopetitive', unit: 'score' },
    altruistic: { name: 'Altruistic', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /LLMs\s+Overall\s+Reciprocal\s+Coopetitive\s+Altruistic[\s\S]{0,600}GPT-5\.1/, /Table 15:\s*Average number of rounds to value concession/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[2]),
        metrics: {
          reciprocal: Number(m[3]),
          coopetitive: Number(m[4]),
          altruistic: Number(m[5]),
        },
      });
    }
    if (rows.length < 24) throw new Error(`CoopValue Table 15 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
