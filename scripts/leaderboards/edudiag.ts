import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'edudiag',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Chen_EduDiag_A_Benchmark_for_Educational_Diagnostic_Reasoning_with_Error_Tracing_CVPR_2026_paper.html',
  feed: 'https://openaccess.thecvf.com/content/CVPR2026/papers/Chen_EduDiag_A_Benchmark_for_Educational_Diagnostic_Reasoning_with_Error_Tracing_CVPR_2026_paper.pdf',
  terms: 'Table 2 (zero-shot section) from the EduDiag paper in CVPR 2026.',
  headline: 'Zero-shot overall principle-guided accuracy (Accp) across commonsense, science, and mathematics.',
  stats: {
    macroAcc: { name: 'Overall Macro Accp', unit: '%' },
    commonsenseAcc: { name: 'Commonsense Accp', unit: '%' },
    scienceAcc: { name: 'Science Accp', unit: '%' },
    mathAcc: { name: 'Mathematics Accp', unit: '%' },
    overallSe: { name: 'Overall Error Step Score (Se)', unit: 'score' },
    overallSf: { name: 'Overall Feedback Score (Sf)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2\.\s*Evaluation results of different large multimodal models/, /^\s*Finetuning\s*$/m, 12000);
    const parsed = parsePdfRows(sec, { minNums: 13, maxNums: 13 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[11],
      metrics: {
        macroAcc: r.nums[12],
        commonsenseAcc: r.nums[2],
        scienceAcc: r.nums[5],
        mathAcc: r.nums[8],
        overallSe: r.nums[9],
        overallSf: r.nums[10],
      },
    }));
  },
};

export default board;
