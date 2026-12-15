import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1798.pdf';

// Appendix A.3.1 specifies official HF checkpoints: Qwen/Qwen3-8B, Qwen/Qwen3-32B,
// meta-llama/Llama-3.1-8B-Instruct, meta-llama/Llama-3.1-70B-Instruct.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-32B': 'Qwen3-32B',
  'LLaMA3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA3.1-70B': 'Llama-3.1-70B-Instruct',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro',
};

const board: Leaderboard = {
  benchmark: 'trizbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1798/',
  feed: FEED,
  terms: 'Table 2 from the TRIZBench Findings of ACL 2026 paper (2026.findings-acl.1798, ACL Anthology, CC BY 4.0).',
  headline: 'Case-level contradiction pair matching F1 (%) at threshold 0.65 from Table 2, with contradiction detection F1 and patent-level Hit@3 in parts.',
  parts: {
    caseHasF1: { name: 'Case Contradiction Detection (HasF1)', unit: '%' },
    patentHit3: { name: 'Patent Pair Hit@3', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Method\s+Case\s+Patent/, /Table 2:\s*Main results on contradiction prediction\./, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(ZS|FS|LoRA)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\b/);
      if (!m) continue;
      const raw = m[1].trim();
      const method = m[2].trim();
      if (isRefRow(raw)) continue;
      const base = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const hasF1 = round(Number(m[3]) * 100, 1);
      const pairF1 = round(Number(m[4]) * 100, 1);
      const patentHit3 = round(Number(m[5]) * 100, 1);
      if (method === 'LoRA') {
        rows.push({
          model: `${base} (LoRA)`,
          score: pairF1,
          metrics: { caseHasF1: hasF1, patentHit3 },
        });
      } else {
        rows.push({
          model: base,
          setting: method === 'ZS' ? 'zero-shot' : 'few-shot',
          score: pairF1,
          metrics: { caseHasF1: hasF1, patentHit3 },
        });
      }
    }
    if (rows.length < 10) throw new Error('TRIZBench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
