// CHAIR measures object hallucination in image captions on the MSCOCO Karpathy test split.
// Table 1 compares seven image captioning models trained with cross-entropy, self-critical, or GAN
// losses using beam search (beam size 5). CHAIRs (sentence-level hallucination rate, lower is
// better) is the first CHAIR column and serves as the headline, while CHAIRi (instance-level) and
// SPICE, METEOR, and CIDEr are stored as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/D18-1437.pdf';

const board: Leaderboard = {
  benchmark: 'caption-hallucination-assessment-with-image-relevance',
  static: 'paper',
  url: 'https://aclanthology.org/D18-1437/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/D18-1437/.',
  headline: 'Table 1 reports sentence-level (CHAIRs) and instance-level (CHAIRi) hallucination rates. The headline is CHAIRs, which appears first.',
  stats: {
    chairI: { name: 'CHAIRi (instance level)', unit: '%', better: 'lower' },
    spice: { name: 'SPICE', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Hallucination analysis on the Karpathy Test set')[0]?.split('\f').at(-1) ?? '';
    if (!/Cross Entropy\s+Self Critical/.test(block) || !/CHs\s+CHi/.test(block)) {
      throw new Error('CHAIR Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    let rightSetting = 'Self-critical loss (beam 5)';
    for (const line of block.split('\n')) {
      if (/Cross Entropy\s+GAN/.test(line)) {
        rightSetting = 'GAN loss (beam 5)';
        continue;
      }
      const m = line.match(/^\s*(LRCN|FC|Att2In|TopDown-BB|TopDown|NBT|GAN)[*†‡ ]*(?:X\s+)?(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(.*)$/);
      if (!m) continue;
      const model = m[1];
      const [s1, m1, c1, chs1, chi1] = [m[2], m[3], m[4], m[5], m[6]].map(Number);
      rows.push({
        model,
        setting: 'Cross-entropy loss (beam 5)',
        score: chs1,
        metrics: { chairI: chi1, spice: s1, meteor: m1, cider: c1 },
      });
      const r = m[7].trim().match(/^(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (r) {
        const [s2, m2, c2, chs2, chi2] = [r[1], r[2], r[3], r[4], r[5]].map(Number);
        rows.push({
          model,
          setting: rightSetting,
          score: chs2,
          metrics: { chairI: chi2, spice: s2, meteor: m2, cider: c2 },
        });
      }
    }
    return checked(rows, 13);
  },
};

export default board;
