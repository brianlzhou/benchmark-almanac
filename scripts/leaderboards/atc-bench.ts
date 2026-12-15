import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'atc-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1552/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1552.pdf',
  terms: 'Table 2 from the ATC-Bench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Macro-average Task Success Rate (TSR) across four air traffic control task families.',
  stats: {
    nfz1Ac: { name: '1AC-NFZ TSR', unit: '%' },
    conf2Ac: { name: '2AC-Conflict TSR', unit: '%' },
    nfz2Ac: { name: '2AC-NFZ TSR', unit: '%' },
    conf3Ac: { name: '3AC-Conflict TSR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /General-purpose LLMs, ordered by macro-average TSR/, /Deterministic diagnostic baselines/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[4],
      metrics: {
        nfz1Ac: r.nums[0],
        conf2Ac: r.nums[1],
        nfz2Ac: r.nums[2],
        conf3Ac: r.nums[3],
      },
    }));
  },
};

export default board;
