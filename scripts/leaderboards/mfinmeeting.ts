import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'mfinmeeting',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.14/',
  feed: 'https://aclanthology.org/2025.findings-acl.14.pdf',
  terms: 'Table 5 from the MFinMeeting paper in Findings of ACL 2025 (CC BY 4.0).',
  headline: 'Overall GPT-4-Judge micro-average score across summarization, QA pair extraction, and question answering.',
  stats: {
    summarization: { name: 'Summarization GPT-4-Judge', unit: '%' },
    qaExtraction: { name: 'QA Pair Extraction GPT-4-Judge', unit: '%' },
    qa: { name: 'Question Answering GPT-4-Judge', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Summarization\s+QA Pair Extraction\s+Question Answering\s+Overall/, /Table 5:/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 13, maxNums: 13 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[12],
      metrics: {
        summarization: r.nums[3],
        qaExtraction: r.nums[7],
        qa: r.nums[11],
      },
    }));
  },
};

export default board;
