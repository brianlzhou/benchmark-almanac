// CovidDialog-English tests medical dialogue response generation for COVID-19 patient consultations.
// Reads Table 4 from the ACL 2021 paper PDF, using BLEU-4 as the headline score and keeping NIST-4, BLEU-2, METEOR,
// Perplexity, Entropy-4, Dist-1, and Dist-2 in stats, while omitting the unnamed "Ours" column.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/2021.acl-short.112.pdf';
const MODELS = ['Transformer', 'GPT-2 Small', 'GPT-2 Medium', 'GPT-2 Large', 'BART', 'BART+TAPT'];

const board: Leaderboard = {
  benchmark: 'covid-dialogue',
  static: 'paper',
  url: 'https://aclanthology.org/2021.acl-short.112/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2021.acl-short.112/.',
  headline: 'The paper reports multiple automatic generation metrics with no single aggregate, so this uses BLEU-4 from Table 4.',
  stats: {
    perplexity: { name: 'Perplexity', unit: 'score', better: 'lower' },
    nist4: { name: 'NIST-4', unit: 'score', better: 'higher' },
    bleu2: { name: 'BLEU-2', unit: '%', better: 'higher' },
    meteor: { name: 'METEOR', unit: '%', better: 'higher' },
    entropy4: { name: 'Entropy-4', unit: 'score', better: 'higher' },
    dist1: { name: 'Distinct-1', unit: '%', better: 'higher' },
    dist2: { name: 'Distinct-2', unit: '%', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 4: Performance on the CovidDialog-English test set.')[0]?.split('Perplexity').at(-1);
    if (!block?.includes('BLEU-4') || !block.includes('METEOR')) {
      throw new Error('CovidDialog Table 4 missing');
    }
    const fullBlock = 'Perplexity' + block;
    const readRow = (label: string) => {
      const line = fullBlock.split(/\r?\n/).find((l) => l.trimStart().startsWith(label));
      if (!line) throw new Error(`Missing Table 4 row ${label}`);
      const nums = [...line.matchAll(/\d+\.\d+/g)].map((m) => Number(m[0]));
      if (nums.length < 6) throw new Error(`Short Table 4 row ${label}: ${line}`);
      return nums.slice(0, 6);
    };
    const ppl = readRow('Perplexity');
    const nist4 = readRow('NIST-4');
    const bleu2 = readRow('BLEU-2');
    const bleu4 = readRow('BLEU-4');
    const meteor = readRow('METEOR');
    const entropy4 = readRow('Entropy-4');
    const dist1 = readRow('Dist-1');
    const dist2 = readRow('Dist-2');

    const rows: LeaderboardRow[] = MODELS.map((model, i) => ({
      model,
      score: bleu4[i],
      metrics: {
        perplexity: ppl[i],
        nist4: nist4[i],
        bleu2: bleu2[i],
        meteor: meteor[i],
        entropy4: entropy4[i],
        dist1: dist1[i],
        dist2: dist2[i],
      },
    }));
    return checked(rows, 6);
  },
};

export default board;
