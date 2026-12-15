import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact model names from Table 4 and Appendix B.2 of the paper
const MODEL_MAP: Record<string, string> = {
  'Gemini 3': 'Gemini 3 (variant unspecified)',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-3B': 'Qwen2.5-3B',
  'Llama 3.1 8B': 'Llama 3.1-8B',
  'Llama 3.2 3B': 'Llama 3.2 3B',
  'DISC-LawLLM': 'DISC-LawLLM-13B',
  Chatlaw: 'ChatLaw-7B',
  LawGPT: 'LawGPT-7B',
};

const board: Leaderboard = {
  benchmark: 'pub-lawbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1680/',
  feed: 'https://aclanthology.org/2026.acl-long.1680.pdf',
  terms: 'Table 4 from the Pub-LawBench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Overall performance-oriented average score (0-100 scale) across 13 Instant QA and Legal Generation tasks on Pub-LawBench.',
  parts: {
    instantQa: { name: 'Instant QA', group: 'Task family' },
    legalGen: { name: 'Legal Generation', group: 'Task family' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Instant\s+QA\s+Legal\s+Gen/, /Table\s+4:\s*Overall performance/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 14, maxNums: 14 });
    const rows: LeaderboardRow[] = [];

    const avg = (xs: number[]) => round(xs.reduce((s, v) => s + v, 0) / xs.length, 1);

    for (const r of parsed) {
      const raw = cleanCell(r.label);
      const instantQa = avg(r.nums.slice(0, 7));
      const legalGen = avg(r.nums.slice(7, 13));
      const overall = r.nums[13];
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: overall,
        metrics: { instantQa, legalGen },
      });
    }

    if (rows.length < 17) throw new Error(`Pub-LawBench Table 4 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
