// RMIR tests reasoning-intensive multimodal image retrieval across 1,634 queries spanning functional,
// temporal, and causal relationships. Table 2 reports Recall@20 and Recall@50 (%) for 11 multimodal
// retrievers across each category and overall Average. Average Recall@20 is the headline, with Average
// Recall@50 kept as a stat and all category scores kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Li_RMIR_A_Benchmark_Dataset_for_Reasoning-Intensive_Multimodal_Image_Retrieval_CVPR_2026_paper.pdf';

const board: Leaderboard = {
  benchmark: 'rmir',
  static: 'paper',
  url: 'https://github.com/amazon-science/rmir',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2026.',
  aliases: {
    'Phi-4-Multimodal-Instruct-5.6B': 'phi-4-multimodal',
  },
  parts: {
    functionalR20: { name: 'Functional R@20', group: 'Functional', unit: '%' },
    functionalR50: { name: 'Functional R@50', group: 'Functional', unit: '%' },
    temporalR20: { name: 'Temporal R@20', group: 'Temporal', unit: '%' },
    temporalR50: { name: 'Temporal R@50', group: 'Temporal', unit: '%' },
    causalR20: { name: 'Causal R@20', group: 'Causal', unit: '%' },
    causalR50: { name: 'Causal R@50', group: 'Causal', unit: '%' },
  },
  stats: {
    avgR50: { name: 'Average Recall@50', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. Performance of various multimodal retrievers on RMIR')[0]?.split('\f').at(-1);
    if (!section?.includes('Retriever Models') || !section.includes('UME-R1-7B')) {
      throw new Error('Missing RMIR Table 2');
    }
    const num8 = Array.from({ length: 8 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num8}\\s*$`, 'gm');
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].trim();
      const [functionalR20, functionalR50, temporalR20, temporalR50, causalR20, causalR50, score, avgR50] = m.slice(2).map(Number);
      rows.push({
        model,
        score,
        metrics: { functionalR20, functionalR50, temporalR20, temporalR50, causalR20, causalR50, avgR50 },
      });
    }
    return checked(rows, 11);
  },
};

export default board;
