import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'searchgeo',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2128/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2128.pdf',
  terms: 'Table 1 from the SearchGEO paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Attack-conditioned Attack Success Rate (ASR, lower is safer) across search agent backends.',
  stats: {
    cond2a: { name: 'Condition 2A ASR', unit: '%', better: 'lower' },
    cond2b: { name: 'Condition 2B ASR', unit: '%', better: 'lower' },
    cond3: { name: 'Condition 3 ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Backend\s+ASR↓ \(%\)/, /Table 1:\s*Cross-backend/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 12 });
    return parsed.map((r) => {
      const metrics: Record<string, number> = {};
      if (Number.isFinite(r.nums[8])) metrics.cond2a = r.nums[8];
      if (Number.isFinite(r.nums[9])) metrics.cond2b = r.nums[9];
      if (Number.isFinite(r.nums[10])) metrics.cond3 = r.nums[10];
      return {
        model: guardSnapshot(r.label),
        score: r.nums[0],
        metrics,
      };
    });
  },
};

export default board;
