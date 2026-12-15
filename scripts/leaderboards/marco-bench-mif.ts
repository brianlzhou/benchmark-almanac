import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^Gemini1\.5-flash$/i, 'Gemini 1.5 Flash')
    .replace(/^Claude3\.5-sonnet$/i, 'Claude 3.5 Sonnet')
    .replace(/^LLaMA3\./i, 'Llama-3.')
    .replace(/^Gemma2-/i, 'Gemma-2-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'marco-bench-mif',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.1172/',
  feed: 'https://aclanthology.org/2025.acl-long.1172.pdf',
  terms: 'Table 2 from the Marco-Bench-MIF paper in ACL 2025 (CC BY 4.0).',
  headline: 'Overall average accuracy across strict and loose prompt-level and instruction-level metrics over 30 languages.',
  stats: {
    promptStrict: { name: 'Prompt-Level Strict', unit: '%' },
    promptLoose: { name: 'Prompt-Level Loose', unit: '%' },
    instStrict: { name: 'Instruction-Level Strict', unit: '%' },
    instLoose: { name: 'Instruction-Level Loose', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Prompt \(S\)\s+Prompt \(L\)\s+Inst\. \(S\)/, /Table 2:\s*Overall results/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const right = rawLine.slice(54).trim();
      const m = right.match(/^([A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      if (isRefRow(m[1])) continue;
      rows.push({
        model: normalizeModel(m[1]),
        score: Number(m[6]),
        metrics: {
          promptStrict: Number(m[2]),
          promptLoose: Number(m[3]),
          instStrict: Number(m[4]),
          instLoose: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
