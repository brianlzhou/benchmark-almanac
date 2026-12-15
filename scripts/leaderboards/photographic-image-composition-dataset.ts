// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// Photographic Image Composition Dataset (PICD) tests whether multimodal models distinguish photographic
// compositions, count visual elements, and identify their arrangement. Table 3 evaluates 10 MLLMs across
// four accuracy tasks (Task I avg-CDA1, Task II avg-CDA2, Task III Accn, Task IV Acct), scaled from 0 to 1
// fractions to percentages (0 to 100).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2025/papers/Zhao_Can_Machines_Understand_Composition_Dataset_and_Benchmark_for_Photographic_Image_CVPR_2025_paper.pdf';

const pct = (s: string) => Number((Number(s) * 100).toFixed(1));

const board: Leaderboard = {
  benchmark: 'photographic-image-composition-dataset',
  static: 'paper',
  url: 'https://github.com/CV-xueba/PICD_ImageComposition',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2025.',
  headline: 'The paper reports no overall score in Table 3, so this is the plain mean of accuracy (%) across all four composition tasks.',
  parts: {
    task1: { name: 'Task I: Composition triplet distinction (avg-CDA1)', unit: '%' },
    task2: { name: 'Task II: Composition classification (avg-CDA2)', unit: '%' },
    task3: { name: 'Task III: Visual element counting (Accn)', unit: '%' },
    task4: { name: 'Task IV: Topological arrangement (Acct)', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3. Performance of MLLMs in four evaluation tasks.')[1]?.split('Task I. Composition Triplet Distinction')[0];
    if (!section?.includes('avg-CDA1') || !section.includes('Qwen-VL-max')) {
      throw new Error('Missing PICD Table 3');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s*\[\d+\]\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\b/gm;
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].trim();
      const [task1, task2, task3, task4] = m.slice(2).map(pct);
      const score = Number(((task1 + task2 + task3 + task4) / 4).toFixed(2));
      rows.push({ model, score, metrics: { task1, task2, task3, task4 } });
    }
    return checked(rows, 10);
  },
};

export default board;
