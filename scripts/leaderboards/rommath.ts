import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'rommath',
  static: 'paper',
  url: 'https://aclanthology.org/2025.naacl-long.582/',
  feed: 'https://aclanthology.org/2025.naacl-long.582.pdf',
  terms: 'Table 2 from the RoMMath paper in NAACL 2025 (CC BY 4.0).',
  headline: 'Average accuracy across seven adversarial visual and textual math perturbation sets.',
  stats: {
    origAcc: { name: 'Original Set Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Text-level Perturb\s+Vision-level Perturb/, /Table 2:\s*Performance of MLLM/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label.replace(/\uFB01/g, 'fi')),
      score: r.nums[8],
      metrics: { origAcc: r.nums[0] },
    }));
  },
};

export default board;
