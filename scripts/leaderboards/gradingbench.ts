import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'gradingbench',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/4168',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/4775.pdf',
  terms: 'Table 2 from the GradingBench paper in ECCV 2026.',
  headline: 'Overall average across mAP, answer-free accuracy, and answer-based accuracy over L1 to L3 tasks.',
  stats: {
    l1Map: { name: 'L1 Single-Question mAP', unit: '%' },
    l1AccF: { name: 'L1 Answer-Free Accuracy', unit: '%' },
    l1AccB: { name: 'L1 Answer-Based Accuracy', unit: '%' },
    l2AccF: { name: 'L2 Answer-Free Accuracy', unit: '%' },
    l3AccF: { name: 'L3 Full-Page Answer-Free Accuracy', unit: '%' },
    l3AccB: { name: 'L3 Full-Page Answer-Based Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2:\s*Comprehensive Grading Performance Across All Task Levels/, /This metric evaluates the overall spatial alignment/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[9],
      metrics: {
        l1Map: r.nums[0],
        l1AccF: r.nums[1],
        l1AccB: r.nums[2],
        l2AccF: r.nums[4],
        l3AccF: r.nums[7],
        l3AccB: r.nums[8],
      },
    }));
  },
};

export default board;
