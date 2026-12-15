// Language Model Council (LMC): peer-judged benchmark for subjective emotional intelligence prompts.
// Reads the official canonical leaderboard JSON hosted by Justin Zhao (the author of llm-council.com).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://llm-council.com';
const FEED = 'https://www.justinxzhao.com/assets/data/lmc/leaderboard.json';

interface LmcEntry {
  rank: number;
  llm: string;
  score: number;
  lower?: number;
  upper?: number;
  releaseDate?: string;
  size?: string;
  license?: string;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

function normalizeModel(raw: string): string {
  const s = raw.trim();
  // Board releaseDate is 04/24 (April 2024 Command R+, distinct from Aug 2024 command-r-plus Refresh).
  if (/^command-r-plus$/i.test(s)) return 'Command R+ (April 2024)';
  // April 2024 preview checkpoint (distinct from May 2024 gemini-1-5-pro-may-2024).
  if (/^gemini-1\.5-pro-preview-0409$/i.test(s)) return 'gemini-1.5-pro-preview-0409 (April 2024 preview)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'language-model-council',
  url: URL,
  feed: FEED,
  headline: 'Bradley-Terry expected win rate (%) across the Language Model Council peer-judging benchmark (baseline qwen1.5-32B-chat = 50.0%).',
  terms: 'Public research leaderboard JSON published by the Language Model Council authors at llm-council.com and justinxzhao.com.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-4-turbo-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-4-0613': 'gpt-4-jun-2023',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'claude-3-opus-20240229': 'claude-3-opus',
    'claude-3-sonnet-20240229': 'claude-3-sonnet',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'llama-3-70b-chat-hf': 'llama-3-70b',
    'llama-3-8b-chat-hf': 'llama-3-8b',
    'command-r': 'command-r-03-2024',
    'open-mixtral-8x7b': 'mixtral-8x7b',
    'open-mixtral-8x22b': 'mixtral-8x22b',
    // Board releaseDate explicitly pins 02/24 (Feb 2024 Mistral Large 2402).
    'mistral-large-latest': 'mistral-large',
    'qwen1.5-110B-chat': 'qwen1-5-110b',
    'qwen1.5-72B-chat': 'qwen1-5-72b',
    'qwen1.5-32B-chat': 'qwen1-5-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<LmcEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (!r.llm || typeof r.score !== 'number' || !Number.isFinite(r.score)) continue;
      const low = typeof r.lower === 'number' && Number.isFinite(r.lower) && r.lower !== 0 ? round2(r.score + r.lower) : undefined;
      const high = typeof r.upper === 'number' && Number.isFinite(r.upper) && r.upper !== 0 ? round2(r.score + r.upper) : undefined;
      const sizeNum = r.size?.match(/^(\d+(?:\.\d+)?)\s*B$/i);
      const params = sizeNum ? Number(sizeNum[1]) : undefined;
      const license = r.license && !/^proprietary$/i.test(r.license) ? r.license : undefined;
      const open = r.license ? !/^proprietary$/i.test(r.license) : undefined;
      rows.push({
        model: normalizeModel(r.llm),
        score: r.score,
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(params ? { params } : {}),
        ...(license ? { license } : {}),
        ...(open !== undefined ? { open } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Language Model Council returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
