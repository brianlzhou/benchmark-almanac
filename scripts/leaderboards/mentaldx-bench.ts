import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'mentaldx-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1225/',
  feed: 'https://aclanthology.org/2026.acl-long.1225.pdf',
  terms: 'Table 2 from the MentalDx Bench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Joint psychiatric diagnostic accuracy (JA) across 712 de-identified clinical records.',
  stats: {
    categoryAcc: { name: 'Category Accuracy (CA)', unit: '%' },
    disorderAcc: { name: 'Disorder Accuracy (DA)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+ANX\s+CATA\s+SUD/, /Table 2:\s*Performance of mainstream LLMs/, 12000);
    const parsed = parsePdfRows(sec, { minNums: 19, maxNums: 19 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[18],
      metrics: {
        categoryAcc: r.nums[16],
        disorderAcc: r.nums[17],
      },
    }));
  },
};

export default board;
