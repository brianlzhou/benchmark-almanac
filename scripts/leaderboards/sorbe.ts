import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'sorbe',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/zhao26ac.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhao26ac/zhao26ac.pdf',
  terms: 'Table 2 from the SORBE paper in ICML 2026 (PMLR v306).',
  headline: 'Accuracy on SORBE multi-image pathology VQA tasks.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2\.\s*Comparison with state-of-the-art models on general medical VQA/, /the experimental background/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 8, stripDashes: true });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[r.nums.length - 1],
    }));
  },
};

export default board;
