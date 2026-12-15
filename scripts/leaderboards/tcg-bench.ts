import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-eacl.353.pdf';

const MODEL_MAP: Record<string, string> = {
  'LLaMA 3.2-11B': 'Llama-3.2-11B-Vision-Instruct',
  'LLaMA 3.3-70B': 'Llama-3.3-70B-Instruct',
  'Qwen3 4B': 'Qwen3-4B',
  'Qwen3 8B': 'Qwen3-8B',
  'Qwen3 30B': 'Qwen3-30B-A3B',
  'Qwen3 32B': 'Qwen3-32B',
  'Qwen3 235B': 'Qwen3-235B-A22B',
  'Gemini 2.5-Flash-Preview': 'Gemini 2.5 Flash Preview (snapshot unspecified)',
  'Gemini 2.5-Flash-Preview:thinking': 'Gemini 2.5 Flash Preview Thinking (snapshot unspecified)',
  'DeepSeek R1-Distil-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'Grok 3-Mini': 'Grok 3 Mini',
};

const board: Leaderboard = {
  benchmark: 'tcg-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.353/',
  feed: FEED,
  terms: 'Table 8 from the TCG-Bench Findings of EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'English trading card game win rate (%) against the 5-rollout Monte Carlo opponent (Table 8), with 1-rollout and 2-rollout win rates in stats.',
  stats: {
    rollout1WinRate: { name: 'EN Rollout 1 Win Rate', unit: '%' },
    rollout2WinRate: { name: 'EN Rollout 2 Win Rate', unit: '%' },
    rollout10WinRate: { name: 'EN Rollout 10 Win Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 8:\s*TCG-Bench Full Results/, /B\s+Gameplay Walkthrough/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b(LLaMA|Qwen3|Gemini|DeepSeek|Grok)\s+EN\s+(\S+)\s+(.+)$/);
      if (!m) continue;
      const key = m[1] + ' ' + m[2];
      const modelName = MODEL_MAP[key];
      if (!modelName) continue;
      const tokens = [...m[3].matchAll(/(?:(\d+\.\d+)\s+\[[^\]]+\]|(–)\s+(?:–))/g)];
      if (tokens.length < 4) continue;
      const val = (idx: number) => (tokens[idx][1] ? Number(tokens[idx][1]) : undefined);
      const r5 = val(2);
      if (r5 === undefined) continue;
      const r1 = val(0);
      const r2 = val(1);
      const r10 = val(3);
      rows.push({
        model: guardSnapshot(modelName),
        score: r5,
        metrics: {
          ...(r1 !== undefined ? { rollout1WinRate: r1 } : {}),
          ...(r2 !== undefined ? { rollout2WinRate: r2 } : {}),
          ...(r10 !== undefined ? { rollout10WinRate: r10 } : {}),
        },
      });
    }
    if (rows.length < 10) throw new Error('TCG-Bench Table 8 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
