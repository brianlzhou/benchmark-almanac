import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'sourceclash',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1283/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1283.pdf',
  terms: 'Table 1 from the SourceClash paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Valid-answer rate under conflicting retrieval (Conflict condition, converted to percent).',
  stats: {
    suppRed: { name: 'Supportive Redundant Rate', unit: '%' },
    suppComp: { name: 'Supportive Complementary Rate', unit: '%' },
    noSkills: { name: 'No-Skills Rate', unit: '%' },
    noRag: { name: 'No-RAG Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Conflict\s+Supp\.-Red\.\s+Supp\.-Comp\./, /Table 1:\s*Valid-answer rates/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round(r.nums[0] * 100, 1),
      metrics: {
        suppRed: round(r.nums[1] * 100, 1),
        suppComp: round(r.nums[2] * 100, 1),
        noSkills: round(r.nums[3] * 100, 1),
        noRag: round(r.nums[4] * 100, 1),
      },
    }));
  },
};

export default board;
