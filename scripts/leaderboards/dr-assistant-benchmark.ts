import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1826.pdf';

const board: Leaderboard = {
  benchmark: 'dr-assistant-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1826/',
  feed: FEED,
  terms: 'Tables 1 and 8 from the Dr. Assistant Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: "Average ICD diagnostic recall at inquiry round 5, the paper's primary diagnostic reasoning criterion.",
  stats: {
    precision: { name: 'ICD Precision (Round 5)', unit: 'score', better: 'higher' },
    f1: { name: 'ICD F1 (Round 5)', unit: 'score', better: 'higher' },
    recallR3: { name: 'ICD Recall (Round 3)', unit: 'score', better: 'higher' },
    recallR10: { name: 'ICD Recall (Round 10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Precision\s+Recall\s+F1[\s\S]{0,120}Round n\s+n=3\s+n=5\s+n=10/,
      /Table 8:\s*ICD-F1/,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => ({
      model: r.label === 'DeepSeek-R1-Distill-14B' ? 'DeepSeek-R1-Distill-Qwen-14B' : guardSnapshot(r.label),
      score: r.nums[4],
      metrics: {
        precision: r.nums[1],
        f1: r.nums[7],
        recallR3: r.nums[3],
        recallR10: r.nums[5],
      },
    }));
  },
};

export default board;
