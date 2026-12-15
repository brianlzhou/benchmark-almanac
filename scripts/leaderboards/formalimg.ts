import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1243.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Pro-Image': 'Gemini 3 Pro Image Preview (nano-banana-pro)',
  'Gemini-2.5-Flash-Image': 'Gemini 2.5 Flash Image Preview (nano-banana)',
  'Flux1.dev': 'FLUX.1 [dev]',
};

const board: Leaderboard = {
  benchmark: 'formalimg',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1243/',
  feed: FEED,
  terms: 'Table 1 from the FormalImG Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports Natural and Knolling overall satisfaction rates separately, so this is their plain mean across all 4,000 instructions.',
  parts: {
    natural: 'Natural',
    knolling: 'Knolling',
  },
  stats: {
    naturalG07: { name: 'Natural Max Level at 70% Threshold', unit: 'count', better: 'higher' },
    knollingG07: { name: 'Knolling Max Level at 70% Threshold', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /\bNatural\b[\r\n]+\s*GPT-Image-2/, /Table 1:\s*Instruction satisfaction rates/, 8000);

    const natural = new Map<string, { overall: number; g07: number }>();
    const knolling = new Map<string, { overall: number; g07: number }>();
    let mode: 'natural' | 'knolling' = 'natural';
    const order: string[] = [];

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Knolling\s*$/.test(line)) {
        mode = 'knolling';
        continue;
      }
      const m = line.match(/^\s*(.+?)\s+((?:\d+(?:\.\d+)?\s+){14}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const rawModel = cleanCell(m[1]).replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!rawModel || isRefRow(rawModel)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      // 10 K levels (0..9), E (10), M (11), H (12), O (13), G0.7 (14)
      const entry = { overall: nums[13], g07: nums[14] };
      if (mode === 'natural') {
        if (!natural.has(rawModel)) order.push(rawModel);
        natural.set(rawModel, entry);
      } else {
        knolling.set(rawModel, entry);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const rawModel of order) {
      const n = natural.get(rawModel);
      const k = knolling.get(rawModel);
      if (!n || !k) continue;
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: round((n.overall + k.overall) / 2, 2),
        metrics: {
          natural: n.overall,
          knolling: k.overall,
          naturalG07: n.g07,
          knollingG07: k.g07,
        },
      });
    }
    return rows;
  },
};

export default board;
