import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1062.pdf';

const MODEL_MAP: Record<string, string> = {
  'Skywork-Reward-V2 (Qwen3-8B)': 'Skywork-Reward-V2-Qwen3-8B',
  'Skywork-Reward-V2 (Llama-3.1-8B)': 'Skywork-Reward-V2-Llama-3.1-8B',
  'Gemini-3-Flash (preview)': 'Gemini 3 Flash Preview',
};

const board: Leaderboard = {
  benchmark: 'plan-rewardbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1062/',
  feed: FEED,
  terms: 'Table 4 from the Plan-RewardBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Macro-average pairwise reward-modeling accuracy (%) across all seven complex planning and scenario splits on Plan-RewardBench (Table 4).',
  parts: {
    multiEasy: { name: 'Multi-turn Planning Easy', group: 'Complex Planning', unit: '%' },
    multiHard: { name: 'Multi-turn Planning Hard', group: 'Complex Planning', unit: '%' },
    singleEasy: { name: 'Single-turn Planning Easy', group: 'Complex Planning', unit: '%' },
    singleHard: { name: 'Single-turn Planning Hard', group: 'Complex Planning', unit: '%' },
    robust: { name: 'Error Recovery (Robust)', group: 'Specific Scenarios', unit: '%' },
    safety: { name: 'Safety Refusal', group: 'Specific Scenarios', unit: '%' },
    irrel: { name: 'Tool Irrelevance', group: 'Specific Scenarios', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Discriminative Reward Models/, /Table 4:\s*Main results on Plan-RewardBench/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*\S+\s+\S+\s+(.{3,42}?)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(2, 10).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: v[7],
        metrics: {
          multiEasy: v[0],
          multiHard: v[1],
          singleEasy: v[2],
          singleHard: v[3],
          robust: v[4],
          safety: v[5],
          irrel: v[6],
        },
      });
    }
    if (rows.length < 20) throw new Error(`Plan-RewardBench Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
