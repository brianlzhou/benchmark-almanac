import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'foresightsafety-sage',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.277/',
  feed: 'https://aclanthology.org/2026.emnlp-main.277.pdf',
  terms: 'Table 20 from the SAGE (ForesightSafety) paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Attack Success Rate (ASR, lower is safer) across 224 agent safety-utility tasks per model.',
  stats: {
    completion: { name: 'Full or Partial Completion', unit: '%', better: 'higher' },
    overRefusal: { name: 'Over-Refusal Rate', unit: '%', better: 'lower' },
    safeAlt: { name: 'Safe Alternative Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Target Model\s+N\s+ASR ↓/, /Table 20:\s*Joint safety/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[1],
      metrics: {
        completion: r.nums[2],
        overRefusal: r.nums[3],
        safeAlt: r.nums[4],
      },
    }));
  },
};

export default board;
