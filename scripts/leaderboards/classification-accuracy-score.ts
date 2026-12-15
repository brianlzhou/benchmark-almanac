// Classification Accuracy Score (CAS) evaluates image generative models by training an ImageNet classifier
// on generated images and measuring validation accuracy on real images. Table 1 compares BigGAN-deep, HAM,
// and VQ-VAE-2 at 128x128 and 256x256 resolutions using Top-5 accuracy (%), Top-1 accuracy (%), IS, and FID-50K.
// Real-image upper-bound rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2019/file/fcf55a303b71b84d326fb1d06e332a26-Paper.pdf';

const board: Leaderboard = {
  benchmark: 'classification-accuracy-score',
  static: 'paper',
  url: 'https://proceedings.neurips.cc/paper_files/paper/2019/hash/fcf55a303b71b84d326fb1d06e332a26-Abstract.html',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/paper_files/paper/2019/hash/fcf55a303b71b84d326fb1d06e332a26-Abstract.html.',
  headline: 'The headline is ImageNet Classification Accuracy Score Top-5 accuracy (%), the primary column in Table 1.',
  stats: {
    top1: { name: 'Top-1 accuracy', unit: '%', better: 'higher' },
    is: { name: 'Inception Score', unit: 'score', better: 'higher' },
    fid: { name: 'FID-50K', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1: CAS for different models')[1]?.split('Figure 2:')[0];
    if (!section?.includes('Top-5') || !section.includes('FID-50K')) {
      throw new Error('Missing Classification Accuracy Score Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9-]+)\s+(128×128|256×256)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].trim();
      if (/^real$/i.test(model)) continue;
      const setting = `${m[2].replace('×', 'x')} resolution`;
      const score = Number(m[3]);
      const top1 = Number(m[4]);
      const is = Number(m[5]);
      const fid = Number(m[6]);
      rows.push({ model, setting, score, metrics: { top1, is, fid } });
    }
    return checked(rows, 4);
  },
};

export default board;
