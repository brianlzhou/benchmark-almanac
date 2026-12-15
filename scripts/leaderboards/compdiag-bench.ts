import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'compdiag-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/gao26c.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/gao26c/gao26c.pdf',
  terms: 'Table 6 from the CompDiag-Bench (Salus) paper in ICML 2026 (PMLR v306).',
  headline: 'Top-1 clinical diagnostic accuracy on 269 high-complexity cases.',
  stats: {
    top2: { name: 'Top-2 Accuracy', unit: '%' },
    top3: { name: 'Top-3 Accuracy', unit: '%' },
    level3: { name: 'Completely Correct (Level 3)', unit: '%' },
    level0: { name: 'Incorrect (Level 0)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 6\.\s*Comprehensive comparison of static clinical reasoning/, /Table 7\./, 9000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[0],
      metrics: {
        top2: r.nums[1],
        top3: r.nums[2],
        level3: r.nums[3],
        level0: r.nums[6],
      },
    }));
  },
};

export default board;
