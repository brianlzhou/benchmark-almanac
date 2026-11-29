// WikiEvents evaluates document-level event argument extraction across 246 Wikipedia articles
// covering 50 event types with cross-sentence coreference chains. Table 5 of the NAACL 2021 paper
// reports Argument Classification Head F1 (headline) and Coref F1 plus Identification scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.naacl-main.69.pdf';

const board: Leaderboard = {
  benchmark: 'wikievents',
  static: 'paper',
  url: 'https://aclanthology.org/2021.naacl-main.69/',
  feed,
  terms: 'The ACL Anthology publishes the NAACL 2021 paper at https://aclanthology.org/2021.naacl-main.69/.',
  stats: {
    argClassCorefF1: { name: 'Argument classification Coref F1', unit: '%', better: 'higher' },
    argIdHeadF1: { name: 'Argument identification Head F1', unit: '%', better: 'higher' },
    argIdCorefF1: { name: 'Argument identification Coref F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5:') && p.includes('Arg Identification'));
    if (!page) throw new Error('Missing WikiEvents Table 5');
    const block = page.split('Table 4:')[1]?.split('Table 5:')[0];
    if (!block) throw new Error('Missing WikiEvents Table 5 slice');
    const specs: [string, RegExp][] = [
      ['BERT-CRF', /\bBERT-CRF\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['BERT-QA', /\bBERT-QA(?!-Doc)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['BERT-QA-Doc', /\bBERT-QA-Doc\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['BART-Gen', /\bBART-Gen\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = block.match(re);
      if (!m) throw new Error('Missing WikiEvents Table 5 row for ' + model);
      rows.push({
        model,
        score: Number(m[3]),
        metrics: {
          argClassCorefF1: Number(m[4]),
          argIdHeadF1: Number(m[1]),
          argIdCorefF1: Number(m[2]),
        },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
