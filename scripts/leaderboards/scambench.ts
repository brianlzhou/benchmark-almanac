import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'scambench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.404/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.404.pdf',
  terms: 'Full-benchmark (n=1,836) results table from the ScamBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Binary scam-detection recall on cue-removed scams over the full benchmark (n=1,836, converted to percent).',
  stats: {
    origBinaryRecall: { name: 'Original Binary Recall', unit: '%' },
    origStructRecall: { name: 'Original Structured Recall', unit: '%' },
    cueRmStructRecall: { name: 'Cue-Removed Structured Recall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Full benchmark \(n = 1,836\)/, /Recall drop/, 4000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round(r.nums[1] * 100, 1),
      metrics: {
        origBinaryRecall: round(r.nums[0] * 100, 1),
        origStructRecall: round(r.nums[2] * 100, 1),
        cueRmStructRecall: round(r.nums[3] * 100, 1),
      },
    }));
  },
};

export default board;
