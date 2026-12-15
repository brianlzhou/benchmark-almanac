import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1409.pdf';

// Exact snapshots documented in Section 4.1 (lines 300-309) of the MDC-Bench Findings of ACL 2026 paper.
// Gemini-2.5-Pro has no snapshot date stated and remains guarded.
function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'Gemini-nothinking') return { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'Non-thinking' };
  if (s === 'Gemini-thinking') return { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'Thinking' };
  if (s === 'Claude-nothinking') return { model: 'claude-sonnet-4-5-20250929', setting: 'Non-thinking' };
  if (s === 'Claude-thinking') return { model: 'claude-sonnet-4-5-20250929', setting: 'Thinking' };
  const map: Record<string, string> = {
    'Llama-3.2-1B': 'Llama-3.2-1B-Instruct',
    'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
    'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
    'Gemma2-9B': 'Gemma 2 9B',
    'Gemma2-27B': 'Gemma 2 27B',
    'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
    'Qwen2.5-14B': 'Qwen2.5-14B-Instruct',
    'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
    'Qwen3-8B': 'Qwen3-8B',
    'Qwen3-14B': 'Qwen3-14B',
    'Qwen3-32B': 'Qwen3-32B',
    'DeepSeek-R1': 'DeepSeek-R1-0528',
    'DeepSeek-V3.1': 'DeepSeek-V3.1',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'mdc-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1409/',
  feed: FEED,
  terms: 'Table 2 from the MDC-Bench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean causal accuracy (%) across Basic and Hard modes on MDC-Bench (Table 2), with Basic, Hard, and all four causal task means in parts.',
  parts: {
    basic: { name: 'Basic Mode', group: 'Mode', unit: '%' },
    hard: { name: 'Hard Mode', group: 'Mode', unit: '%' },
    reasoning: { name: 'Causal Reasoning', group: 'Task', unit: '%' },
    intervention: { name: 'Causal Intervention', group: 'Task', unit: '%' },
    decision: { name: 'Causal Decision', group: 'Task', unit: '%' },
    counterfactual: { name: 'Counterfactual Reasoning', group: 'Task', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Reasoning\s+Intervention\s+Decision\s+Counterfactual\s+Average/, /Table 2:\s*The overall results of various LLMs/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((nums[8] + nums[9]) / 2, 2),
        metrics: {
          basic: nums[8],
          hard: nums[9],
          reasoning: round((nums[0] + nums[1]) / 2, 2),
          intervention: round((nums[2] + nums[3]) / 2, 2),
          decision: round((nums[4] + nums[5]) / 2, 2),
          counterfactual: round((nums[6] + nums[7]) / 2, 2),
        },
      });
    }
    if (rows.length < 17) throw new Error(`MDC-Bench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
