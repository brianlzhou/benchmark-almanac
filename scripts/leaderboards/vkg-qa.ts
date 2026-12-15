import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'vkg-qa',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Du_VKG-QA_Visual_Knowledge_Graph-based_Question_Answer_for_Large_Multimodal_Models_CVPR_2026_paper.html',
  feed: 'https://openaccess.thecvf.com/content/CVPR2026/papers/Du_VKG-QA_Visual_Knowledge_Graph-based_Question_Answer_for_Large_Multimodal_Models_CVPR_2026_paper.pdf',
  terms: 'Table 1 from the VKG-QA paper in CVPR 2026.',
  headline: 'Average accuracy across visual perception, graph understanding, and graph reasoning tasks.',
  stats: {
    graphUnderstanding: { name: 'Graph Understanding', unit: '%' },
    singleHop: { name: '1-Hop Reasoning', unit: '%' },
    multiHop: { name: 'Multi-Hop Reasoning', unit: '%' },
    superlative: { name: 'Superlative Reasoning', unit: '%' },
    condConstraint: { name: 'Conditional Constraint Reasoning', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 1\.\s*Performance of different LMMs on VKG-QA/, /4\.2\.\s*Main Results/, 10000);
    const parsed = parsePdfRows(sec, { minNums: 15, maxNums: 15 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[14],
      metrics: {
        graphUnderstanding: r.nums[5],
        singleHop: r.nums[10],
        multiHop: r.nums[11],
        superlative: r.nums[12],
        condConstraint: r.nums[13],
      },
    }));
  },
};

export default board;
