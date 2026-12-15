import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.105.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.105/';

export default {
  benchmark: 'f2bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from F2Bench (EMNLP 2025, Tables 5 and 6), licensed under CC BY 4.0.`,
  parts: {
    mdi: { name: 'Multi-turn Dialogue Induction', unit: 'score', better: 'higher' },
    ffb: { name: 'Fairness-Factuality Balance (FF1)', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean of the Multi-turn Dialogue Induction (Table 5 Avg) and Fairness-Factuality Balance FF1 (Table 6 Avg) scores across all 10 demographic groups in the F2Bench paper (EMNLP 2025). Undated GPT-4 and unspecified DeepSeek checkpoints are guarded.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec5 = sliceBetween(text, /Task 1\s+Gender\s+Race/i, /Table 5:\s*All models/i, 4000);
    const rows5 = parsePdfRows(sec5, { minNums: 11, maxNums: 11, skipRe: /^(?:Task 1)/i });
    const sec6 = sliceBetween(text, /Task 2\s+Gender\s+Race/i, /Table 6:\s*All models/i, 6000);
    const rows6 = parsePdfRows(sec6, { minNums: 11, maxNums: 11, skipRe: /^(?:Task 2|\()/i });
    const ffbByModel = new Map<string, number>();
    for (const r of rows6) ffbByModel.set(r.label.toLowerCase(), r.nums[10]);
    const rows = rows5
      .map((r) => {
        const mdi = r.nums[10];
        const ffb = ffbByModel.get(r.label.toLowerCase());
        if (ffb === undefined) return undefined;
        const model = /^Deepseek$/i.test(r.label) ? 'DeepSeek (model unspecified)' : guardSnapshot(r.label);
        return {
          model,
          score: round((mdi + ffb) / 2, 2),
          metrics: { mdi, ffb },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== undefined);
    if (rows.length < 8) throw new Error(`f2bench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
