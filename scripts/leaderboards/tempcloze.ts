import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.651.pdf';

const MODEL_MAP: Record<string, string> = {
  'Seed1.8': 'Seed1.8',
  'Qwen3.5-Plus': 'Qwen3.5-Plus',
  'Gemini2.5-Pro': 'Gemini 2.5 Pro',
  'Gemini2.5-Flash': 'Gemini 2.5 Flash',
  'GPT5.4': 'GPT-5.4',
  'Claude4.6-Sonnet': 'Claude Sonnet 4.6',
  'Claude4.6-Opus': 'Claude Opus 4.6',
  'Gemini3-Flash': 'Gemini 3 Flash',
  'Seed1.6': 'Doubao-Seed-1.6',
  'Grok4.1': 'Grok 4.1',
  'Qwen3.5-397B-A17B': 'Qwen3.5-397B-A17B',
  'Qwen3.5-35B-A3B': 'Qwen3.5-35B-A3B',
  'KimiK2.5': 'Kimi K2.5',
  'Qwen3VL-32B-I': 'Qwen3-VL-32B-Instruct',
  'Qwen3VL-32B-T': 'Qwen3-VL-32B-Thinking',
  'Qwen3VL-8B-I': 'Qwen3-VL-8B-Instruct',
  'Qwen3VL-8B-T': 'Qwen3-VL-8B-Thinking',
  'Qwen3VL-4B-I': 'Qwen3-VL-4B-Instruct',
  'Qwen3VL-4B-T': 'Qwen3-VL-4B-Thinking',
  'Qwen2.5VL-7B-I': 'Qwen2.5-VL-7B-Instruct',
  'InternVL3.5-38B': 'InternVL3.5-38B',
  'InternVL3.5-8B': 'InternVL3.5-8B',
  'InternVL3-38B': 'InternVL3-38B',
  'KimiVL-A3B-T': 'Kimi-VL-A3B-Thinking',
  'KimiVL-A3B-I': 'Kimi-VL-A3B-Instruct',
  'LLaVA-CriticR1-7B': 'LLaVA-Critic-R1-7B',
  'GLM4.6V-Flash': 'GLM-4.6V-Flash',
  'ThinkLiteVL-7B': 'ThinkLite-VL-7B',
  'MiMoVL-7B-RL': 'MiMo-VL-7B-RL',
  'MiMoVL-7B-SFT': 'MiMo-VL-7B-SFT',
  'Molmo2-8B': 'Molmo2-8B',
};

const board: Leaderboard = {
  benchmark: 'tempcloze',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.651/',
  feed: FEED,
  terms: 'Table 2 from the TempCloze Findings of EMNLP 2026 paper (2026.findings-emnlp.651, ACL Anthology, CC BY 4.0).',
  parts: {
    semantic: { name: 'Semantic (S)', unit: '%' },
    alignment: { name: 'Alignment (A)', unit: '%' },
    progression: { name: 'Progression (P)', unit: '%' },
  },
  stats: {
    cumAtLeast1: { name: 'Cumulative At Least 1', unit: '%', better: 'higher' },
    cumAtLeast2: { name: 'Cumulative At Least 2', unit: '%', better: 'higher' },
    cumAll3: { name: 'Cumulative All 3 (3/3)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Main results on TempCloze\./, /Random\s+[–-]/, 8000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+([✓✗])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/u,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const think = m[2] === '✓';
      const nums = m.slice(3, 10).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        setting: think ? 'thinking' : 'non-thinking',
        score: nums[3],
        metrics: {
          semantic: nums[0],
          alignment: nums[1],
          progression: nums[2],
          cumAtLeast1: nums[4],
          cumAtLeast2: nums[5],
          cumAll3: nums[6],
        },
      });
    }
    if (rows.length < 28) throw new Error('TempCloze Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
