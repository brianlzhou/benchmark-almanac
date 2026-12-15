import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'best-code-efficiency',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/shen26ac.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/shen26ac/shen26ac.pdf',
  terms: 'Table 2 from the BEST (Code Efficiency) paper in ICML 2026 (PMLR v306).',
  headline: 'Overall Time-Space Dual Efficiency dual@10 (tau=1.2, sigma=1.2, 0 to 1 scale).',
  stats: {
    dualAt1: { name: 'Overall Dual@1', unit: 'score' },
    passAt10: { name: 'Overall Pass@10', unit: 'score' },
    timeDual10: { name: 'Time Efficiency Dual@10', unit: 'score' },
    spaceDual10: { name: 'Space Efficiency Dual@10', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2\.\s*Code efficiency evaluation on 50 widely-studied LLMs/, /Figure 2\.\s|3\.\d+\.|4\.\s*Experimental/, 22000);
    const parsed = parsePdfRows(sec, { minNums: 14, maxNums: 14 });
    return parsed.map((r) => {
      let model = r.label;
      let setting: string | undefined;
      if (/^DeepSeek-V3\.2-Thinking$/i.test(model)) {
        model = 'DeepSeek-V3.2';
        setting = 'Thinking';
      }
      return {
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: r.nums[12],
        metrics: {
          dualAt1: r.nums[11],
          passAt10: r.nums[13],
          timeDual10: r.nums[1],
          spaceDual10: r.nums[4],
        },
      };
    });
  },
};

export default board;
