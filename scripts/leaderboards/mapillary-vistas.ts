// Mapillary Vistas benchmarks street-level semantic segmentation across 66 classes using mean IoU (%).
// Table 2 compares Wider Network and PSPNet architectures and training extensions on validation mean IoU (%)
// and test mean IoU (%) where reported. Validation mean IoU is the headline because all single-model rows report it.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content_ICCV_2017/papers/Neuhold_The_Mapillary_Vistas_ICCV_2017_paper.pdf';

const board: Leaderboard = {
  benchmark: 'mapillary-vistas',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content_iccv_2017/html/Neuhold_The_Mapillary_Vistas_ICCV_2017_paper.html',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/ICCV2017.',
  headline: 'The headline is validation mean IoU (%) from Table 2, with test mean IoU kept as a part where reported.',
  parts: {
    testMiou: { name: 'Test mean IoU', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. Semantic segmentation results')[0]?.split('mean IoU validation')[1];
    if (!section?.includes('Wider Network') || !section.includes('PSPNet')) {
      throw new Error('Missing Mapillary Vistas Table 2');
    }
    const specs: [RegExp, string, string][] = [
      [/uniform sampling, cross entropy loss\s+(\d+\.\d+)\s+(\d+\.\d+)/, 'Wider Network', 'Uniform sampling, cross entropy'],
      [/uniform sampling\s+(\d+\.\d+)\s+(\d+\.\d+)/, 'Wider Network', 'Loss max-pooling, uniform sampling'],
      [/balanced class sampling\s+(\d+\.\d+)\s+(\d+\.\d+)/, 'Wider Network', 'Loss max-pooling, balanced class sampling'],
      [/PSPNet\s*\[\d+\]\s*\(single model & scale\)\s+(\d+\.\d+)/, 'PSPNet', 'Single model and scale'],
      [/\+ HDC \+ aux\. loss\s+(\d+\.\d+)/, 'PSPNet', 'With HDC and auxiliary loss'],
      [/\+ class reweighting\s+(\d+\.\d+)/, 'PSPNet', 'With HDC, aux loss, class reweighting'],
      [/\+ Cityscapes pre-training\s+(\d+\.\d+)/, 'PSPNet', 'With Cityscapes pre-training'],
      [/\+ multi-scale test \(6 scales\)\s+(\d+\.\d+)/, 'PSPNet', 'Multi-scale test (6 scales)'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [re, model, setting] of specs) {
      const m = section.match(re);
      if (!m) throw new Error(`Missing Mapillary Vistas row: ${model} (${setting})`);
      const score = Number(m[1]);
      const metrics = m[2] ? { testMiou: Number(m[2]) } : undefined;
      rows.push({ model, setting, score, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
