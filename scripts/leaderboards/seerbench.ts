import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'seerbench',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/5109',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/8883.pdf',
  terms: 'Table 3 from the SEERBench paper in ECCV 2026.',
  headline: 'Overall average accuracy across ten ego-exo spatial reasoning categories.',
  stats: {
    cca: { name: 'Cross-Camera Alignment', unit: '%' },
    rDir: { name: 'Relative Direction', unit: '%' },
    rDist: { name: 'Relative Distance', unit: '%' },
    eec: { name: 'Ego-Exo Consistency', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Closed-source Models/, /\(3\) Ego/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[10],
      metrics: {
        cca: r.nums[0],
        rDir: r.nums[1],
        rDist: r.nums[2],
        eec: r.nums[9],
      },
    }));
  },
};

export default board;
