import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2349.pdf';

const MODEL_MAP: Record<string, string> = {
  'DeepSeek-V3-0324': 'DeepSeek-V3 (Mar 2025)',
  'Qwen-A22B': 'Qwen3-235B-A22B',
  'Qwen-32B-Think': 'Qwen3-32B (thinking)',
};

const board: Leaderboard = {
  benchmark: 'meeseeks-multilingual',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2349/',
  feed: FEED,
  terms: 'Table 1 from the Meeseeks-Multilingual Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall Round 9 constraint satisfaction rate (%) across 11 languages, computed as the unweighted mean of General and Regional R9 scores (Table 1), with Round 0 scores in stats.',
  parts: {
    generalR9: { name: 'General Constraints (R9)', unit: '%' },
    regionalR9: { name: 'Regional Constraints (R9)', unit: '%' },
  },
  stats: {
    generalR0: { name: 'General Constraints (R0)', unit: '%', better: 'higher' },
    regionalR0: { name: 'Regional Constraints (R0)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /General\s+Regional\s+Overall[\s\S]{0,160}?R0\s+R9\s+R0\s+R9\s+R9/, /Table 1:\s*Main results/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(GPT-4\.1|Doubao-1\.6|DeepSeek-V3-0324|DeepSeek-V3|GPT-4o|Qwen-A22B|Longcat-Chat|Longcat-Eco|Qwen-32B-Think)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: Number(m[6]),
        metrics: {
          generalR9: Number(m[3]),
          regionalR9: Number(m[5]),
          generalR0: Number(m[2]),
          regionalR0: Number(m[4]),
        },
      });
    }
    if (rows.length < 9) throw new Error(`Meeseeks-Multilingual Table 1 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
