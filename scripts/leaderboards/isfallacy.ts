import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'isfallacy',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.59/',
  feed: 'https://aclanthology.org/2026.acl-long.59.pdf',
  terms: 'Table 1 from the ISFallacy paper in ACL 2026 (CC BY 4.0).',
  headline: 'Final Fallacy Awareness Rate (FARI&II) after both dialogue stages.',
  stats: {
    farStage1: { name: 'Stage I Fallacy Awareness Rate', unit: '%' },
    detectionF1: { name: 'Fallacy Detection F1', unit: '%' },
    classificationF1: { name: 'Fallacy Classification F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Fallacy Awareness Task\s+Fallacy Detection Task\s+Fallacy Classification Task/, /Table 1:/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[1],
      metrics: {
        farStage1: r.nums[0],
        detectionF1: r.nums[5],
        classificationF1: r.nums[8],
      },
    }));
  },
};

export default board;
