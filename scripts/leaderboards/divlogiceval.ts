import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.47.pdf';

// Exact model IDs printed in parentheses inside Table 9.
// gemini-1.5-pro and gpt-3.5-turbo lack snapshot dates and remain guarded.
// OpenAI o1-preview* is skipped because footnote * notes it was evaluated only on a subset.
const MODEL_MAP: Record<string, string | null> = {
  'mixtral-8x7B-instruct-v0.1': 'Mixtral-8x7B-Instruct-v0.1',
  'llama-3.3-70b-instruct': 'Llama-3.3-70B-Instruct',
  'qwen2.5-72b-instruct': 'Qwen2.5-72B-Instruct',
  'gemini-1.5-pro': 'Gemini 1.5 Pro (snapshot unspecified)',
  'gpt-3.5-turbo': 'GPT-3.5-Turbo (snapshot unspecified)',
  'gpt-4-1106-preview': 'gpt-4-1106-preview',
  'gpt-4o-2024-05-13': 'gpt-4o-2024-05-13',
  'o1-preview-2024-09-12': null,
};

const board: Leaderboard = {
  benchmark: 'divlogiceval',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.47/',
  feed: FEED,
  terms: 'Table 9 from the DivLogicEval Findings of EMNLP 2025 paper (2025.findings-emnlp.47, ACL Anthology, CC BY 4.0).',
  headline: 'Overall PartialCircular (PC) logical reasoning score on the full DivLogicEval test set under 0-shot and 3-shot settings from Table 9 (excluding o1-preview which was run on a subset), with question-type PC scores in parts and ACC and Circular (CIR) in stats.',
  parts: {
    test3e1c: 'Test-3e1c (PC)',
    test3c1e: 'Test-3c1e (PC)',
    testMissing: 'Test-missing (PC)',
  },
  stats: {
    acc: { name: 'Accuracy (ACC)', unit: '%', better: 'higher' },
    cir: { name: 'Circular Score (CIR)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Settings\s+Metrics\s+Test\s+Test-3e1c\s+Test-3c1e\s+Test-missing/,
      /Table 9:\s*Performance with respect to the three question types/,
      6000,
    );

    const lines = sec.split(/\r?\n/);
    // Each model block spans 6 metric lines (0-shot ACC/CIR/PC + 3-shot ACC/CIR/PC) with "(model-id)" on line 4
    const blocks: { id: string; startLine: number }[] = [];
    for (let i = 0; i < lines.length; i++) {
      const pm = lines[i].match(/^\s*\(([A-Za-z0-9._-]+)\)\s*$/);
      if (pm) blocks.push({ id: cleanCell(pm[1]), startLine: i });
    }

    const rows: LeaderboardRow[] = [];
    for (const blk of blocks) {
      const mapped = blk.id in MODEL_MAP ? MODEL_MAP[blk.id] : guardSnapshot(blk.id);
      if (mapped === null) continue;
      // Search lines around blk.startLine: 0-shot is within [startLine-4 .. startLine], 3-shot within [startLine+1 .. startLine+5]
      const readSetting = (from: number, to: number, setting: string) => {
        let acc: number[] | undefined;
        let cir: number[] | undefined;
        let pc: number[] | undefined;
        for (let i = Math.max(0, from); i < Math.min(lines.length, to); i++) {
          const m = lines[i].match(/\b(ACC|CIR|PC)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/);
          if (!m) continue;
          const nums = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
          if (m[1] === 'ACC') acc = nums;
          else if (m[1] === 'CIR') cir = nums;
          else if (m[1] === 'PC') pc = nums;
        }
        if (pc && acc && cir) {
          rows.push({
            model: mapped,
            setting,
            score: pc[0],
            metrics: {
              test3e1c: pc[1],
              test3c1e: pc[2],
              testMissing: pc[3],
              acc: acc[0],
              cir: cir[0],
            },
          });
        }
      };
      readSetting(blk.startLine - 4, blk.startLine + 1, '0-shot');
      readSetting(blk.startLine + 1, blk.startLine + 6, '3-shot');
    }
    if (rows.length < 14) throw new Error(`divlogiceval: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
