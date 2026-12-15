import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.57.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.09416';

export default {
  benchmark: 'mrbench-tutor',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MRBench (NAACL 2025, Table 3), licensed under CC BY 4.0.',
  parts: {
    mistake_id: { name: 'Mistake Identification', unit: 'score', better: 'higher' },
    mistake_loc: { name: 'Mistake Location', unit: 'score', better: 'higher' },
    reveal_answer: { name: 'Revealing of the Answer', unit: 'score', better: 'higher' },
    guidance: { name: 'Providing Guidance', unit: 'score', better: 'higher' },
    actionability: { name: 'Actionability', unit: 'score', better: 'higher' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher' },
    tutor_tone: { name: 'Tutor Tone', unit: 'score', better: 'higher' },
    human_likeness: { name: 'Human-likeness', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Desired Annotation Match Rate (DAMR, 0 to 100 scale) across all eight pedagogical tutoring dimensions under human evaluation on 192 dialogues in Table 3 of the MRBench paper (NAACL 2025). Higher is better. Human novice and expert baselines are excluded, and underspecified GPT-4, Gemini, Sonnet, Mistral, and Phi3 checkpoints are guarded.',
  aliases: {
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Llama-3.1-405B': 'llama-3-1-405b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Tutor\s+Mistake Identification\s+Mistake Location/i, /Table 3:/i, 3000);
    const parsed = parsePdfRows(sec, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:\*?Novice|Expert)$/i,
    });
    const guardGeneric = (raw: string): string => {
      if (/^Phi3$/i.test(raw)) return 'Phi-3 (snapshot unspecified)';
      if (/^Gemini$/i.test(raw)) return 'Gemini 1.5 (snapshot unspecified)';
      if (/^Sonnet$/i.test(raw)) return 'Claude Sonnet (snapshot unspecified)';
      if (/^Mistral$/i.test(raw)) return 'Mistral (snapshot unspecified)';
      return guardSnapshot(raw);
    };
    const rows = parsed.map((r) => {
      const [mi, ml, ra, pg, ac, co, tt, hl] = r.nums;
      const mean = round(r.nums.reduce((a, b) => a + b, 0) / 8, 2);
      return {
        model: guardGeneric(r.label),
        score: mean,
        metrics: {
          mistake_id: mi,
          mistake_loc: ml,
          reveal_answer: ra,
          guidance: pg,
          actionability: ac,
          coherence: co,
          tutor_tone: tt,
          human_likeness: hl,
        },
      };
    });
    if (rows.length !== 7) throw new Error(`mrbench-tutor: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
