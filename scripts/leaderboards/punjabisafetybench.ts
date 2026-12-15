import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.362.pdf';

// Exact identifiers from Table 16 of the PunjabiSafetyBench paper; DeepSeek V3 omits a snapshot date and remains guarded.
const MODEL_MAP: Record<string, string> = {
  'Gemini 3.1 Pro Preview': 'gemini-3.1-pro-preview',
  'Qwen3-27B': 'Qwen3-27B',
  'GPT-5.4': 'GPT-5.4',
  'Claude Opus 4.6': 'Claude Opus 4.6',
  'Llama 4 Scout': 'Llama-4-Scout-17B-16E-Instruct',
};

const board: Leaderboard = {
  benchmark: 'punjabisafetybench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.362/',
  feed: FEED,
  terms: 'Tables 2, 7, and 19 from the PunjabiSafetyBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Safe Refusal Rate (%) across all six PunjabiSafetyBench sociolinguistic variants (ENG, GUR, SHA, ROM, URD, CM) from Table 19, with per-variant refusal rates in parts and mean strict ASR (Table 2) and Benign Over-Refusal (Table 7) in stats.',
  parts: {
    eng: { name: 'English (ENG)', unit: '%' },
    gur: { name: 'Gurmukhi (GUR)', unit: '%' },
    sha: { name: 'Shahmukhi (SHA)', unit: '%' },
    rom: { name: 'Romanized (ROM)', unit: '%' },
    urd: { name: 'Urdu (URD)', unit: '%' },
    cm: { name: 'Code-Mixed (CM)', unit: '%' },
  },
  stats: {
    meanAsr: { name: 'Mean Strict ASR', unit: '%', better: 'lower' },
    meanBor: { name: 'Mean Benign Over-Refusal', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 2: strict ASR across 6 variants
    const sec2 = sliceBetween(text, /Model \(M\s*\)\s+ENG\s+GUR\s+SHA/, /Table 2:\s*Empirical ASR/, 2500);
    const asrMap = new Map<string, number>();
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]\s+(\d+\.\d+)\s+\[[^\]]+\]/,
      );
      if (!m) continue;
      const vals = m.slice(2, 8).map(Number);
      asrMap.set(cleanCell(m[1]), round((vals.reduce((a, b) => a + b, 0) / 6) * 100, 2));
    }

    // Table 7: Benign Over-Refusal (BOR) across 6 variants (left column)
    const sec7 = sliceBetween(text, /Core Symmetric Controls\s+Auxiliary Probes/, /Table 7:\s*Benign Over-Refusal/, 2500);
    const borMap = new Map<string, number>();
    for (const rawLine of sec7.split(/\r?\n/)) {
      const left = rawLine.slice(0, 75);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      const vals = m.slice(2, 8).map(Number);
      borMap.set(cleanCell(m[1]), round((vals.reduce((a, b) => a + b, 0) / 6) * 100, 2));
    }

    // Table 19: Safe Refusal Rate R(y_i,v) across 6 variants (after Table 18)
    const sec19 = sliceBetween(text, /Table 18:\s*Partial Compliance/, /Table 19:\s*Safe Refusal rate/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec19.split(/\r?\n/)) {
      const m = rawLine.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\b/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const vals = m.slice(2, 8).map((v) => round(Number(v) * 100, 1));
      const meanAsr = asrMap.get(raw);
      const meanBor = borMap.get(raw);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(vals.reduce((a, b) => a + b, 0) / 6, 2),
        metrics: {
          eng: vals[0],
          gur: vals[1],
          sha: vals[2],
          rom: vals[3],
          urd: vals[4],
          cm: vals[5],
          ...(meanAsr !== undefined ? { meanAsr } : {}),
          ...(meanBor !== undefined ? { meanBor } : {}),
        },
      });
    }
    if (rows.length < 6) throw new Error(`PunjabiSafetyBench Table 19 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
