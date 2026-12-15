import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.911.pdf';

// Gemini 2.5 Pro/Flash/Flash-lite and Gemini 2.0 Flash lack snapshot dates in the paper
// and remain guarded via guardSnapshot.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemini 3 Flash (Think)': { model: 'Gemini 3 Flash', setting: 'thinking' },
  'Gemini 3 Flash (Non-Think)': { model: 'Gemini 3 Flash', setting: 'non-thinking' },
  'Gemini 2.5 Pro (Think)': { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'thinking' },
  'Gemini 2.5 Pro (Non-Think)': { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'non-thinking' },
  'Gemini 2.5 Flash (Think)': { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'thinking' },
  'Gemini 2.5 Flash (Non-Think)': { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'non-thinking' },
  'Gemini 2.5 Flash-lite (Think)': { model: 'Gemini 2.5 Flash-Lite (snapshot unspecified)', setting: 'thinking' },
  'Gemini 2.5 Flash-lite (Non-Think)': { model: 'Gemini 2.5 Flash-Lite (snapshot unspecified)', setting: 'non-thinking' },
  'Gemini 2.0 Flash': { model: 'Gemini 2.0 Flash (snapshot unspecified)' },
  'Gemini 2.0 Flash-lite': { model: 'Gemini 2.0 Flash-Lite' },
  'Qwen3-Omni 30B (Think)': { model: 'Qwen3-Omni-30B-A3B-Thinking' },
  'Qwen3-Omni 30B (Non-Think)': { model: 'Qwen3-Omni-30B-A3B-Instruct' },
  'Phi-4 Multimodal': { model: 'Phi-4-multimodal' },
  'Qwen2.5-Omni 7B': { model: 'Qwen2.5-Omni-7B' },
  'Qwen2.5-Omni 3B': { model: 'Qwen2.5-Omni-3B' },
  'OmniVinci': { model: 'OmniVinci' },
  'MiniCPM-o 2.6': { model: 'MiniCPM-o-2_6' },
  'Omni-AutoThink': { model: 'Omni-AutoThink' },
};

function parseOmhTable(sec: string): Map<string, { avg: number; pbs: number }> {
  const map = new Map<string, { avg: number; pbs: number }>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.trim().match(/^(.+?)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)$/);
    if (!m) continue;
    const label = cleanCell(m[1]);
    if (!label || isRefRow(label)) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== 8 || nums.some((n) => !Number.isFinite(n))) continue;
    map.set(label, { avg: nums[6], pbs: nums[7] });
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'omhbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.911/',
  feed: FEED,
  terms: 'Table 8 and Table 9 from the OMHBench Findings of ACL 2026 paper (2026.findings-acl.911, ACL Anthology, CC BY 4.0).',
  headline: 'Mean macro-averaged accuracy (%) across OMHBench-Connect (Table 8) and OMHBench-Reasoning (Table 9) for thinking and non-thinking model variants, with split accuracies in parts and mean Path Balance Score (PBS) in stats.',
  parts: {
    connect: 'OMHBench-Connect',
    reasoning: 'OMHBench-Reasoning',
  },
  stats: {
    pbs: { name: 'Mean Path Balance Score (PBS)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t8Idx = text.indexOf('Table 8: Accuracies and Path Balance Scores');
    if (t8Idx < 0) throw new Error('omhbench: Table 8 not found');
    const t8Sec = text.slice(Math.max(0, t8Idx - 3200), t8Idx);
    const t9Sec = sliceBetween(
      text.slice(t8Idx),
      /Accuracy by Reasoning Path/,
      /Table 9:\s*Accuracies and Path Balance Scores/,
      3500,
    );

    const conn = parseOmhTable(t8Sec);
    const reas = parseOmhTable(t9Sec);
    const rows: LeaderboardRow[] = [];
    for (const [label, c] of conn.entries()) {
      const r = reas.get(label);
      if (!r) continue;
      const mapped = MODEL_MAP[label];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(label),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: round((c.avg + r.avg) / 2, 2),
        metrics: {
          connect: c.avg,
          reasoning: r.avg,
          pbs: round((c.pbs + r.pbs) / 2, 2),
        },
      });
    }
    if (rows.length < 18) throw new Error(`omhbench: expected 18 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
