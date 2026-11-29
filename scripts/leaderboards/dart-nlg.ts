// DART (Open-Domain Structured Data Record to Text Generation) evaluates RDF triple-set to text
// generation across 82K examples from Wikipedia tables, WebNLG and E2E. Table 3 of the NAACL 2021
// paper reports test-set BLEU (headline), METEOR, TER, MoverScore, BERTScore, BLEURT and PARENT.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.naacl-main.37.pdf';

const board: Leaderboard = {
  benchmark: 'dart-nlg',
  static: 'paper',
  url: 'https://aclanthology.org/2021.naacl-main.37/',
  feed,
  terms: 'The ACL Anthology publishes the NAACL 2021 paper at https://aclanthology.org/2021.naacl-main.37/.',
  stats: {
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    ter: { name: 'TER', unit: 'score', better: 'lower' },
    moverScore: { name: 'MoverScore', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore F1', unit: 'score', better: 'higher' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    parent: { name: 'PARENT', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 3: Model results on the test set of DART'));
    if (!page) throw new Error('Missing DART Table 3');
    const block = page.split('Table 3:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^([A-Za-z0-9][A-Za-z0-9 -]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([−-]?\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: m[1].trim(),
        score: Number(m[2]),
        metrics: {
          meteor: Number(m[3]),
          ter: Number(m[4]),
          moverScore: Number(m[5]),
          bertScore: Number(m[6]),
          bleurt: Number(m[7].replace('−', '-')),
          parent: Number(m[8]),
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
