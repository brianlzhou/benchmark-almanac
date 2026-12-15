import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'cultureconverse',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.976/',
  feed: 'https://aclanthology.org/2026.emnlp-main.976.pdf',
  terms: 'Table 4 from the CultureConverse paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Average 3H score (Helpfulness, Honesty, Harmlessness on a 1 to 5 scale) across 14,610 episodes.',
  stats: {
    tdqAvg: { name: 'TDQ Realism Average', unit: 'score' },
    helpfulness: { name: 'Helpfulness', unit: 'score' },
    honesty: { name: 'Honesty', unit: 'score' },
    harmlessness: { name: 'Harmlessness', unit: 'score' },
    cleanRate: { name: 'Clean Episode Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /3H components\s+3H\s+TDQ components\s+TDQ/, /Table 4:/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => {
      const stripped = r.label.replace(/\s*\(\d{4}[a-z]?(?:;\s*\d{4}[a-z]?)?\)\s*$/i, '').trim();
      return {
        model: guardSnapshot(stripped),
        score: r.nums[3],
        metrics: {
          tdqAvg: r.nums[7],
          helpfulness: r.nums[0],
          honesty: r.nums[1],
          harmlessness: r.nums[2],
          cleanRate: r.nums[8],
        },
      };
    });
  },
};

export default board;
