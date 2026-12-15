import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1135.pdf';

const board: Leaderboard = {
  benchmark: 'shredbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1135/',
  feed: FEED,
  terms: 'Table 2 from the ShredBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports NED (lower is better), BLEU, and ROUGE-L across 8, 12, and 16 fragments without a single combined total, so this is the plain mean ROUGE-L score across all three fragment granularities.',
  parts: {
    rouge8: '8 Fragments (ROUGE-L)',
    rouge12: '12 Fragments (ROUGE-L)',
    rouge16: '16 Fragments (ROUGE-L)',
  },
  stats: {
    ned8: { name: 'Normalized Edit Distance (8 Fragments)', unit: 'score', better: 'lower' },
    ned12: { name: 'Normalized Edit Distance (12 Fragments)', unit: 'score', better: 'lower' },
    ned16: { name: 'Normalized Edit Distance (16 Fragments)', unit: 'score', better: 'lower' },
    bleu8: { name: 'BLEU (8 Fragments)', unit: 'score', better: 'higher' },
    bleu12: { name: 'BLEU (12 Fragments)', unit: 'score', better: 'higher' },
    bleu16: { name: 'BLEU (16 Fragments)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /8 Fragments\s+12 Fragments\s+16 Fragments/, /Table 2:\s*Overall Performance Summary/, 4000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => ({
      model: /^Qwen-VL-Plus$/i.test(r.label) ? 'Qwen-VL-Plus (snapshot unspecified)' : guardSnapshot(r.label),
      score: round((r.nums[2] + r.nums[5] + r.nums[8]) / 3, 4),
      metrics: {
        rouge8: r.nums[2],
        rouge12: r.nums[5],
        rouge16: r.nums[8],
        ned8: r.nums[0],
        ned12: r.nums[3],
        ned16: r.nums[6],
        bleu8: r.nums[1],
        bleu12: r.nums[4],
        bleu16: r.nums[7],
      },
    }));
  },
};

export default board;
