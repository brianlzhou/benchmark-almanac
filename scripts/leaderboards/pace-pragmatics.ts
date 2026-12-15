import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.959.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Flash': 'Gemini 3 Flash',
  'MiniMax-01': 'MiniMax-Text-01',
  'Claude-3.5-Haiku': 'Claude 3.5 Haiku',
  'ERNIE-4.5': 'ERNIE 4.5',
  'Qwen-3-235B': 'Qwen3-235B-A22B',
  'Doubao-seed-1.6': 'Doubao-Seed-1.6',
};

const board: Leaderboard = {
  benchmark: 'pace-pragmatics',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.959/',
  feed: FEED,
  terms: 'Tables 2 and 8 from the PaCE Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall accuracy across paired pragmatic and literal contexts under zero-shot direct prompting.',
  parts: {
    pragmatic: 'Pragmatic Context',
    literal: 'Literal Context',
  },
  stats: {
    csg: { name: 'Context Sensitivity Gap', unit: '%', better: 'higher', note: 'Literal minus pragmatic accuracy, where values closer to zero indicate less pragmatic hallucination.' },
    csgImp: { name: 'CSG Implicature', unit: '%', better: 'higher' },
    csgSpeechAct: { name: 'CSG Speech Acts', unit: '%', better: 'higher' },
    csgPresup: { name: 'CSG Presupposition', unit: '%', better: 'higher' },
    csgDeixis: { name: 'CSG Deixis', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Overall\s+Prag\s+Lit\s+CSG/,
      /Table 2:\s*Performance Comparison on PaCE/,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    return parsed.map((r) => ({
      model: MODEL_MAP[r.label] ?? guardSnapshot(r.label),
      score: r.nums[0],
      metrics: {
        pragmatic: r.nums[1],
        literal: r.nums[2],
        csg: r.nums[3],
        csgImp: r.nums[4],
        csgSpeechAct: r.nums[5],
        csgPresup: r.nums[6],
        csgDeixis: r.nums[7],
      },
    }));
  },
};

export default board;
