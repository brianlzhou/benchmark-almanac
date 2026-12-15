import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'parameterized-2sat-robustness',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/es-sebbani26a.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/es-sebbani26a/es-sebbani26a.pdf',
  terms: 'Table 9 from the Parameterized 2-SAT Robustness paper in ICML 2026 (PMLR v306).',
  headline: 'Overall SAT/UNSAT decision accuracy over the full parameterized 2-CNF SAT evaluation set.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+TP\s+FP\s+TN\s+FN\s+Acc \(%\)/, /Table 9\.\s*Per-model confusion matrix/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[4],
    }));
  },
};

export default board;
