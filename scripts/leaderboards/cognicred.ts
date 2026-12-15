// The source reports no combined overall column. The headline is the unweighted mean across all ten T1 and T2 capability columns in Table 1, computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw
    .replace(/^InternVL3_5-/i, 'InternVL3.5-')
    .replace(/^MiniCPM-V4_5$/i, 'MiniCPM-V-4.5')
    .replace(/^MiniCPM-o-2_6$/i, 'MiniCPM-o-2.6');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'cognicred',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/5845',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/13540.pdf',
  terms: 'Table 1 from the CogniCred paper in ECCV 2026.',
  headline: 'Unweighted mean accuracy across objective (T1) and subjective (T2) tasks over five reasoning capabilities.',
  stats: {
    t1Avg: { name: 'Objective (T1) Average', unit: '%' },
    t2Avg: { name: 'Subjective (T2) Average', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Closed-source Models/, /Human Score|Table 1:/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    return parsed.map((r) => {
      const t1 = round((r.nums[0] + r.nums[2] + r.nums[4] + r.nums[6] + r.nums[8]) / 5, 2);
      const t2 = round((r.nums[1] + r.nums[3] + r.nums[5] + r.nums[7] + r.nums[9]) / 5, 2);
      const mean = round((t1 + t2) / 2, 2);
      return {
        model: normalizeModel(r.label),
        score: mean,
        metrics: { t1Avg: t1, t2Avg: t2 },
      };
    });
  },
};

export default board;
