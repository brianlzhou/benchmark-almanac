import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1601.pdf';

const board: Leaderboard = {
  benchmark: 'medcpenv',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1601/',
  feed: FEED,
  terms: 'Table 1 from the MedCPEnv Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Composite clinical quality score (0 to 5 scale), macro-averaged across diagnosis, treatment, and safety.',
  stats: {
    diagAcc: { name: 'Diagnostic Accuracy', unit: '%', better: 'higher' },
    diagScore: { name: 'Diagnostic Quality', unit: 'score', better: 'higher' },
    treatAcc: { name: 'Treatment Accuracy', unit: '%', better: 'higher' },
    treatScore: { name: 'Treatment Quality', unit: 'score', better: 'higher' },
    contraViol: { name: 'Contraindication Violation Rate', unit: '%', better: 'lower' },
    safetyScore: { name: 'Safety Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 1:\s*Main results of online models on the MedCPEnv benchmark/,
      /S \(macro-average of three dimensions\)/,
      4000,
    );
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[0],
      metrics: {
        diagAcc: r.nums[1],
        diagScore: r.nums[2],
        treatAcc: r.nums[3],
        treatScore: r.nums[4],
        contraViol: r.nums[5],
        safetyScore: r.nums[6],
      },
    }));
  },
};

export default board;
