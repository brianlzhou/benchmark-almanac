import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1384.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3.1-Pro-Preview': 'gemini-3.1-pro-preview',
  'Gemini-3-Flash-Preview': 'gemini-3-flash-preview',
  'GPT-5.4': 'GPT-5.4',
  'GPT-5.4-Mini': 'GPT-5.4 mini',
  'GLM-5.1': 'GLM-5.1',
  'Kimi-K2.6': 'Kimi K2.6',
  'Doubao-Seed-2.0-Pro': 'Doubao-Seed-2.0-Pro',
  'DeepSeek-V4-Pro': 'DeepSeek-V4-Pro',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'Hy3-preview': 'Hunyuan 3 Preview',
  'MiniMax-M2.7': 'MiniMax-M2.7',
  'Gemma-4-31B': 'Gemma-4-31B-IT',
  'Gemma-4-26B-A4B': 'Gemma-4-26B-A4B-IT',
  'Qwen3.5-27B': 'Qwen3.5-27B',
  'Qwen3.5-122B-A10B-FP8': 'Qwen3.5-122B-A10B',
  'Qwen3.6-27B': 'Qwen3.6-27B',
  'Qwen3.6-35B-A3B': 'Qwen3.6-35B-A3B',
  'GLM-4-32B': 'GLM-4-32B-0414',
};

const board: Leaderboard = {
  benchmark: 'trip-plus',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1384/',
  feed: FEED,
  terms: 'Table 2 from the Trip+ EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Valid plan quality average (Plan Avg., 0 to 1 scale across feasibility, hard constraints, soft preferences, and user simulation) on Trip+ (Table 2), with end-to-end interaction metrics and first-place win rate in stats.',
  parts: {
    feasibility: { name: 'Itinerary Feasibility', unit: 'score' },
    hardCons: { name: 'Hard Constraints', unit: 'score' },
    softPref: { name: 'Soft Preferences', unit: 'score' },
    userSim: { name: 'User Simulator Score', unit: 'score' },
  },
  stats: {
    respAcc: { name: 'Response Mode Accuracy', unit: 'score', better: 'higher' },
    reqFulfill: { name: 'Requirement Fulfillment', unit: 'score', better: 'higher' },
    intentPres: { name: 'Intent Preservation', unit: 'score', better: 'higher' },
    winRate: { name: 'Metric Win Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Main results on Trip\+/, /updates while retaining prior commitments/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[9]),
        metrics: {
          respAcc: Number(m[2]),
          reqFulfill: Number(m[3]),
          intentPres: Number(m[4]),
          feasibility: Number(m[5]),
          hardCons: Number(m[6]),
          softPref: Number(m[7]),
          userSim: Number(m[8]),
          winRate: Number(m[10]),
        },
      });
    }
    if (rows.length < 18) throw new Error(`Trip+ Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
