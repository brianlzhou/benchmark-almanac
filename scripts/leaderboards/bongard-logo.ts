// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// Bongard-LOGO tests visual concept learning and rule induction from positive and negative shape examples.
// Table 1 reports test accuracy (%) averaged over three runs across four test splits: free-form (FF),
// basic shape (BA), combinatorial abstract (CM), and novel abstract (NV). Human rows are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2020/file/bf15e9bbff22c7719020f9df4badc20a-Paper.pdf';

const board: Leaderboard = {
  benchmark: 'bongard-logo',
  static: 'paper',
  url: 'https://proceedings.neurips.cc/paper/2020/hash/bf15e9bbff22c7719020f9df4badc20a-Abstract.html',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/paper/2020/hash/bf15e9bbff22c7719020f9df4badc20a-Abstract.html.',
  headline: 'The paper reports no overall score, so this is the plain mean of test accuracy across its four test splits.',
  parts: {
    ff: { name: 'Free-form shape (FF)', unit: '%' },
    ba: { name: 'Basic shape (BA)', unit: '%' },
    cm: { name: 'Combinatorial abstract (CM)', unit: '%' },
    nv: { name: 'Novel abstract (NV)', unit: '%' },
  },
  stats: {
    trainAcc: { name: 'Train accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1: Model performance versus human performance')[0]?.split('\f').at(-1);
    if (!section?.includes('Test Acc (FF)') || !section.includes('Test Acc (NV)')) {
      throw new Error('Missing Bongard-LOGO Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].replace(/\s*\[\d+\]\s*$/, '').trim();
      if (/^human/i.test(model)) continue;
      const [trainAcc, ff, ba, cm, nv] = [m[2], m[3], m[4], m[5], m[6]].map(Number);
      const score = Number(((ff + ba + cm + nv) / 4).toFixed(2));
      rows.push({ model, score, trials: 3, metrics: { ff, ba, cm, nv, trainAcc } });
    }
    return checked(rows, 8);
  },
};

export default board;
