// AlbumBench tests vision-language models on album-level photo organization across four tasks:
// Intent Selection, Intent Rating, Group Labeling, and Group Clustering. Table 1 reports visual-context
// results mixing higher-better scores (F1, accuracy, ARI, NMI) and lower-better errors (MAE, RMSE).
// The headline is Intent Selection F1 (0 to 1), the first column of Table 1, with key metrics from all
// four tasks kept in parts. Caption-only baselines are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Huang_Beyond_Single_Images_A_Comprehensive_Benchmark_for_Album-Level_Vision-Language_Understanding_CVPR_2026_paper.pdf';

const board: Leaderboard = {
  benchmark: 'albumbench',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Huang_Beyond_Single_Images_A_Comprehensive_Benchmark_for_Album-Level_Vision-Language_Understanding_CVPR_2026_paper.html',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2026.',
  headline: 'The paper reports no overall score across its mixed-metric tasks, so this is Intent Selection F1, the first column of Table 1.',
  aliases: {
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-32B-Thinking': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
  },
  parts: {
    selectionMap: { name: 'Intent Selection mAP', group: 'Intent Selection', unit: 'score' },
    ratingAcc: { name: 'Intent Rating accuracy', group: 'Intent Rating', unit: 'score' },
    ratingMae: { name: 'Intent Rating MAE', group: 'Intent Rating', unit: 'score', better: 'lower' },
    ratingRmse: { name: 'Intent Rating RMSE', group: 'Intent Rating', unit: 'score', better: 'lower' },
    labelingAri: { name: 'Group Labeling ARI', group: 'Group Labeling', unit: 'score' },
    labelingF1: { name: 'Group Labeling F1', group: 'Group Labeling', unit: 'score' },
    labelingNmi: { name: 'Group Labeling NMI', group: 'Group Labeling', unit: 'score' },
    clusteringAri: { name: 'Group Clustering ARI', group: 'Group Clustering', unit: 'score' },
    clusteringF1: { name: 'Group Clustering F1', group: 'Group Clustering', unit: 'score' },
    clusteringNmi: { name: 'Group Clustering NMI', group: 'Group Clustering', unit: 'score' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Task results when visual context is provided')[0]?.split('\f').at(-1);
    if (!section?.includes('Intent Selection') || !section.includes('Group Clustering')) {
      throw new Error('Missing AlbumBench Table 1');
    }
    let mode = '';
    const rows: LeaderboardRow[] = [];
    const num15 = Array.from({ length: 15 }, () => '(\\d+(?:\\.\\d+)?)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][A-Za-z0-9._-]+)\\s+${num15}\\s*$`);
    for (const line of section.split('\n')) {
      if (line.includes('Open-source Instruct VLMs')) { mode = 'Instruct'; continue; }
      if (line.includes('Open-source Thinking VLMs')) { mode = 'Thinking'; continue; }
      if (line.includes('Thinking Minimized')) { mode = 'Thinking minimized'; continue; }
      if (line.includes('Full Thinking')) { mode = 'Full thinking'; continue; }
      if (line.includes('Caption Baseline')) { mode = 'Caption'; continue; }
      if (!mode || mode === 'Caption') continue;
      const m = line.match(rowRe);
      if (!m) continue;
      const base = m[1].trim();
      const vals = m.slice(2).map(Number);
      const isQwen3 = /^Qwen3-VL-/.test(base);
      const model = isQwen3 && (mode === 'Instruct' || mode === 'Thinking') ? `${base}-${mode}` : base;
      rows.push({
        model,
        setting: isQwen3 && (mode === 'Instruct' || mode === 'Thinking') ? undefined : mode,
        score: vals[0],
        metrics: {
          selectionMap: vals[3],
          ratingAcc: vals[4],
          ratingMae: vals[5],
          ratingRmse: vals[6],
          labelingAri: vals[7],
          labelingF1: vals[8],
          labelingNmi: vals[10],
          clusteringAri: vals[11],
          clusteringF1: vals[12],
          clusteringNmi: vals[14],
        },
      });
    }
    return checked(rows, 16);
  },
};

export default board;
