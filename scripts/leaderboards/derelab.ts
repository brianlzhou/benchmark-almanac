import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1625.pdf';

// Exact model variants from Table 3 and Table 20 of the DeReLab EMNLP 2026 paper.
// Note: Qwen3-32B* denotes Qwen3-32B with extended thinking enabled (Table 3).
function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'Qwen3-32B*') return { model: 'Qwen3-32B', setting: 'Thinking' };
  if (s === 'Qwen3-32B') return { model: 'Qwen3-32B', setting: 'Non-thinking' };
  const map: Record<string, string> = {
    'GPT-5.1': 'GPT-5.1',
    'GPT-5-mini': 'GPT-5 mini',
    'Gemma-4-31B': 'Gemma-4-31B-IT',
    'Gemma-4-MoE': 'Gemma-4-26B-A4B-IT',
    'Gemma-4-12B': 'Gemma-4-12B-IT',
    'Gemma-4-E4B': 'Gemma-4-E4B-IT',
    'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
    'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  };
  return { model: map[s] ?? guardSnapshot(s) };
}

interface Cell {
  c1: number;
  c2: number;
  gap: number;
}

const board: Leaderboard = {
  benchmark: 'derelab',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1625/',
  feed: FEED,
  terms: 'Tables 3, 15, and 20 from the DeReLab EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean belief-update accuracy (%) across congruent (C1) and incongruent (C2) turns in both default and inheritance reasoning (Table 15), with per-condition accuracies in parts and confirmation-bias gaps in stats.',
  parts: {
    defaultC1: { name: 'Default Congruent (C1)', unit: '%' },
    defaultC2: { name: 'Default Incongruent (C2)', unit: '%' },
    inheritC1: { name: 'Inheritance Congruent (C1)', unit: '%' },
    inheritC2: { name: 'Inheritance Incongruent (C2)', unit: '%' },
  },
  stats: {
    defaultGap: { name: 'Default Confirmation Bias Gap', unit: '%', better: 'lower' },
    inheritGap: { name: 'Inheritance Confirmation Bias Gap', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Type\s+C1 acc\s+C2 acc\s+Gap/, /Table 15:\s*Full primary bias metrics/, 5000);
    const byKey = new Map<string, { model: string; setting?: string; def?: Cell; inh?: Cell }>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-*]+)\s+(def|inh)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([−\-+]?\d+\.\d+)/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      const kind = m[2] as 'def' | 'inh';
      const cell: Cell = {
        c1: round(Number(m[3]) * 100, 1),
        c2: round(Number(m[4]) * 100, 1),
        gap: round(Number(m[5].replace('−', '-')) * 100, 1),
      };
      const key = `${model}\t${setting ?? ''}`;
      const entry = byKey.get(key) ?? { model, setting };
      entry[kind] = cell;
      byKey.set(key, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const entry of byKey.values()) {
      if (!entry.def || !entry.inh) throw new Error(`DeReLab incomplete default/inheritance cells for ${entry.model}`);
      const score = round((entry.def.c1 + entry.def.c2 + entry.inh.c1 + entry.inh.c2) / 4, 2);
      rows.push({
        model: entry.model,
        ...(entry.setting ? { setting: entry.setting } : {}),
        score,
        metrics: {
          defaultC1: entry.def.c1,
          defaultC2: entry.def.c2,
          inheritC1: entry.inh.c1,
          inheritC2: entry.inh.c2,
          defaultGap: entry.def.gap,
          inheritGap: entry.inh.gap,
        },
      });
    }
    if (rows.length < 10) throw new Error(`DeReLab Table 15 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
