import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1103.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.1103/';

function mean(vals: number[]): number {
  return round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
}

export default {
  benchmark: 'chartom-qa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from CharToM-QA (ACL 2025, Tables 1 and 2), licensed under CC BY 4.0.`,
  parts: {
    mcq_english: { name: 'MCQ Accuracy (English)', unit: '%', better: 'higher' },
    mcq_chinese: { name: 'MCQ Accuracy (Chinese)', unit: '%', better: 'higher' },
    gen_bpc_english: { name: 'Generative BPC (English)', unit: '%', better: 'higher' },
    gen_bpc_chinese: { name: 'Generative BPC (Chinese)', unit: '%', better: 'higher' },
    gen_penalty_english: { name: 'Generative Penalty Rate (English)', unit: '%', better: 'lower' },
    gen_penalty_chinese: { name: 'Generative Penalty Rate (Chinese)', unit: '%', better: 'lower' },
  },
  headline:
    'Mean multichoice QA accuracy (%) averaged across English and Chinese splits, four Theory-of-Mind dimensions (Belief, Intention, Emotion, Desire), and three context lengths (0, 1k, 2k tokens) from Table 2 of the CharToM-QA paper (ACL 2025), alongside generative Bonus Point Coverage and Penalty Rate from Table 1. Undated GPT-4o checkpoint is guarded.',
  aliases: {
    'GPT-3.5-Turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2En = sliceBetween(text, /Accuracy%\s*\(English\)/i, /Accuracy%\s*\(Chinese\)/i, 3000);
    const t2Zh = sliceBetween(text, /Accuracy%\s*\(Chinese\)/i, /Table 2:\s*Multichoice QA performances/i, 3000);
    const t1BpcEn = sliceBetween(text, /Bonus Point Coverage%\s*\(English\)/i, /Penalty Rate%\s*\(English\)/i, 3000);
    const t1PenEn = sliceBetween(text, /Penalty Rate%\s*\(English\)/i, /Bonus Point Coverage%\s*\(Chinese\)/i, 3000);
    const t1BpcZh = sliceBetween(text, /Bonus Point Coverage%\s*\(Chinese\)/i, /Penalty Rate%\s*\(Chinese\)/i, 3000);
    const t1PenZh = sliceBetween(text, /Penalty Rate%\s*\(Chinese\)/i, /Table 1:\s*Generative QA performances/i, 3000);

    const parse12 = (sec: string) =>
      new Map(parsePdfRows(sec, { minNums: 12, maxNums: 12, skipRe: /^(?:Model|Belief|c=0)/i }).map((r) => [r.label, mean(r.nums)]));

    const mcqEn = parse12(t2En);
    const mcqZh = parse12(t2Zh);
    const bpcEn = parse12(t1BpcEn);
    const penEn = parse12(t1PenEn);
    const bpcZh = parse12(t1BpcZh);
    const penZh = parse12(t1PenZh);

    const rows = [...mcqEn.entries()].map(([label, en]) => {
      const zh = mcqZh.get(label);
      if (zh === undefined) throw new Error(`chartom-qa: missing Chinese MCQ row for ${label}`);
      const metrics: Record<string, number> = { mcq_english: en, mcq_chinese: zh };
      if (bpcEn.has(label)) metrics.gen_bpc_english = bpcEn.get(label)!;
      if (bpcZh.has(label)) metrics.gen_bpc_chinese = bpcZh.get(label)!;
      if (penEn.has(label)) metrics.gen_penalty_english = penEn.get(label)!;
      if (penZh.has(label)) metrics.gen_penalty_chinese = penZh.get(label)!;
      return {
        model: guardSnapshot(label),
        score: round((en + zh) / 2, 2),
        metrics,
      };
    });
    if (rows.length < 6) throw new Error(`chartom-qa: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
