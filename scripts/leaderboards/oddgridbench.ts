// OddGridBench tests fine-grained visual discrepancy detection in grids across Color, Size, Rotation,
// Position, and 2-Type, 3-Type, and 4-Type combinations. Table 1 reports exact cell accuracy (%) for
// 19 open-source and proprietary MLLMs, with Total overall accuracy as the headline. Random and Human
// baseline rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Weng_OddGridBench_Exposing_the_Lack_of_Fine-Grained_Visual_Discrepancy_Sensitivity_in_CVPR_2026_paper.pdf';

const board: Leaderboard = {
  benchmark: 'oddgridbench',
  static: 'paper',
  url: 'https://wwwtttjjj.github.io/OddGridBench/',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2026.',
  aliases: {
    'Qwen3-VL-2B': 'qwen3-vl-2b-instruct',
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-30B (Moe)': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
  },
  parts: {
    color: { name: 'Color', unit: '%' },
    size: { name: 'Size', unit: '%' },
    rotation: { name: 'Rotation', unit: '%' },
    position: { name: 'Position', unit: '%' },
    twoType: { name: '2-Type', unit: '%' },
    threeType: { name: '3-Type', unit: '%' },
    fourType: { name: '4-Type', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Accuracies (%) of various MLLMs on the OddGridBench dataset.')[1]?.split('scales with the spatial proximity')[0];
    if (!section?.includes('Rotation') || !section.includes('Total')) {
      throw new Error('Missing OddGridBench Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const num8 = Array.from({ length: 8 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num8}\\s*$`, 'gm');
    for (const m of section.matchAll(rowRe)) {
      const rawModel = m[1].trim();
      if (/^(?:random|human)$/i.test(rawModel)) continue;
      const model = /^Gemini-2\.5-Flash$/i.test(rawModel) ? 'Gemini-2.5-Flash (snapshot unspecified)' : rawModel;
      const [color, size, rotation, position, twoType, threeType, fourType, score] = m.slice(2).map(Number);
      rows.push({
        model,
        score,
        metrics: { color, size, rotation, position, twoType, threeType, fourType },
      });
    }
    return checked(rows, 19);
  },
};

export default board;
