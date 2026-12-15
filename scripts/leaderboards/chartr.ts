import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'chartr',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Chen_ChartR_Evaluating_Reasoning_Accuracy_and_Robustness_in_Chart_Question_Answering_CVPR_2026_paper.html',
  feed: 'https://openaccess.thecvf.com/content/CVPR2026/papers/Chen_ChartR_Evaluating_Reasoning_Accuracy_and_Robustness_in_Chart_Question_Answering_CVPR_2026_paper.pdf',
  terms: 'Table 1 (Average across all five visual variants) from the ChartR paper in CVPR 2026.',
  headline: 'Average Final Answer Accuracy (FAA) across original, noisy, blurred, watermarked, and annotation-removed charts.',
  stats: {
    isa: { name: 'Average ISA', unit: '%' },
    csa: { name: 'Average CSA', unit: '%' },
    cfa: { name: 'Average CFA', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Watermarked version\s+Anno removed version\s+Average/, /points\), and Qwen2\.5-VL-3B/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[10],
      metrics: {
        isa: r.nums[8],
        csa: r.nums[9],
        cfa: r.nums[11],
      },
    }));
  },
};

export default board;
