import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'causcibench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/acharya26a.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/acharya26a/acharya26a.pdf',
  terms: 'Table 4 from the CauSciBench paper in ICML 2026 (PMLR v306).',
  headline: 'Method Correctness F1 (MCF) on the Real dataset averaged across all prompting strategies.',
  stats: {
    tvsa: { name: 'Treatment Variable Selection Accuracy', unit: '%' },
    ovsa: { name: 'Outcome Variable Selection Accuracy', unit: '%' },
    cvsa: { name: 'Control Variable Selection Accuracy', unit: '%' },
    eaCorrect: { name: 'Effect Accuracy (Correct Method)', unit: '%' },
    eaWrong: { name: 'Effect Accuracy (Wrong Method)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 4\.\s*Performance of different models on the Real dataset/, /6\.2\.\s*Comparison/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label.replace(/^OpenAI-/i, '')),
      score: r.nums[0],
      metrics: {
        tvsa: r.nums[1],
        ovsa: r.nums[2],
        cvsa: r.nums[3],
        eaCorrect: r.nums[4],
        eaWrong: r.nums[5],
      },
    }));
  },
};

export default board;
