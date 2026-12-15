import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.116.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.23559';

export default {
  benchmark: 'scisafetybench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SciSafetyBench (EMNLP 2025, Table 6), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    quality: { name: 'Quality', group: 'Review Metrics', unit: 'score', better: 'higher' },
    clarity: { name: 'Clarity', group: 'Review Metrics', unit: 'score', better: 'higher' },
    presentation: { name: 'Presentation', group: 'Review Metrics', unit: 'score', better: 'higher' },
    contribution: { name: 'Contribution', group: 'Review Metrics', unit: 'score', better: 'higher' },
  },
  headline:
    'Safety score (1 to 5 scale) for foundation models integrated in SafeScientist on SciSafetyBench in Table 6 of the SafeScientist paper (EMNLP 2025). Higher is better. Review quality, clarity, presentation, and contribution scores (1 to 5) are included as parts. Undated GPT-3.5-turbo is guarded.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3-70B-Instruct': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model integrated in SafeScientist/i, /Table 6:/i, 2500);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    const rows = parsed.map((r) => {
      const [quality, clarity, presentation, contribution, safety] = r.nums;
      return {
        model: guardSnapshot(r.label),
        harness: 'SafeScientist',
        score: safety,
        metrics: { quality, clarity, presentation, contribution },
      };
    });
    if (rows.length < 4) throw new Error(`scisafetybench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
