import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.992.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.992/';

export default {
  benchmark: 'cmt-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from CMT-Eval (EMNLP 2025 Findings, Table 8), licensed under CC BY 4.0.`,
  parts: {
    standard: { name: 'Standard (DLS)', unit: 'score', better: 'higher' },
    hard: { name: 'Hard (DLS)', unit: 'score', better: 'higher' },
    long_text: { name: 'Long-Text (DLS)', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Dialogue-Level Score (mean DLS across Standard, Hard, and Long-Text subsets on a 1 to 5 scale) from Table 8 of the CMT-Eval paper (EMNLP 2025 Findings). Footnote 2 specifies gpt-4o-2024-11-20 and gpt-4o-mini-2024-07-18.',
  aliases: {
    'GPT-4o': 'gpt-4o-nov-2024',
    'GPT-4o-mini': 'gpt-4o-mini',
    'Llama3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Standard\s+Hard\s+Long-Text/i, /Table 8:\s*The evaluation results/i, 3000);
    const parsed = parsePdfRows(sec, {
      minNums: 10,
      maxNums: 10,
      skipRe: /^(?:Mean|Standard Deviation|Model)/i,
    });
    const rows = parsed.map((r) => ({
      model: r.label,
      score: r.nums[9],
      metrics: {
        standard: r.nums[2],
        hard: r.nums[5],
        long_text: r.nums[8],
      },
    }));
    if (rows.length < 6) throw new Error(`cmt-eval: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
