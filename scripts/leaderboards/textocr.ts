// TextOCR benchmarks arbitrary-shaped scene text recognition and end-to-end text spotting.
// Table 3 reports TextOCR word recognition accuracy (%) for four named text recognition models
// (CRNN, Rosetta, STAR-Net, TPS-ResNet-BiLSTM-Attn) across pretraining and TextOCR fine-tuning
// regimes. The other eight public scene-text test benchmarks in Table 3 are kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2021/papers/Singh_TextOCR_Towards_Large-Scale_End-to-End_Reasoning_for_Arbitrary-Shaped_Scene_Text_CVPR_2021_paper.pdf';

const board: Leaderboard = {
  benchmark: 'textocr',
  static: 'paper',
  url: 'https://textvqa.org/textocr/',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2021.',
  stats: {
    cocotext: { name: 'COCOText word accuracy', unit: '%', better: 'higher' },
    ic15: { name: 'IC15 word accuracy', unit: '%', better: 'higher' },
    cute: { name: 'CUTE word accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Text recognition experiments on the TextOCR dataset.')[0]?.split('\f').at(-1);
    if (!section?.includes('Test Dataset (Word accuracy)') || !section.includes('STAR-Net')) {
      throw new Error('Missing TextOCR Table 3');
    }
    const num9 = Array.from({ length: 9 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*(\\d+)\\s+([A-Za-z][^\\n]*?)\\s*(?:✓\\s+)?(COCOText|TextOCR|S90k\\+ST\\+TextOCR|S90k\\+ST)\\s+${num9}\\s*$`, 'gm');
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(rowRe)) {
      const model = m[2].replace(/\s*\[\d+\]\s*/g, '').replace(/\s*\(ours\)\s*/i, '').trim();
      const trainSet = m[3].trim();
      const vals = m.slice(4).map(Number);
      // vals order: IIIT, SVT, IC03, IC13, IC15, SVTP, CUTE, COCOText, TextOCR
      rows.push({
        model,
        setting: `Trained on ${trainSet}`,
        score: vals[8],
        metrics: { ic15: vals[4], cute: vals[6], cocotext: vals[7] },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
