import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'tmeval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2424/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.2424.pdf',
  terms: 'Table 5 from the TMEval paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Exact-pass rate (EP%) across 253 formal-language machine synthesis specifications.',
  stats: {
    runRate: { name: 'Runnable Rate', unit: '%' },
    e2eRate: { name: 'End-to-End Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const rawSec = sliceBetween(text, /Table 5:\s*Model leaderboard/, /include probing studies/, 5000);
    const sec = rawSec.replace(/\[[^\]]+\]/g, ' ');
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label.replace(/^qwen3-235B$/i, 'Qwen3-235B-A22B')),
      score: r.nums[1],
      metrics: {
        runRate: r.nums[2],
        e2eRate: r.nums[3],
      },
    }));
  },
};

export default board;
