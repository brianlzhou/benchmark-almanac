// BIGPATENT evaluates long-document abstractive summarization over 1.3M US patent documents and
// abstracts across nine CPC patent categories. Table 4 of the ACL 2019 paper reports test-set
// ROUGE-1 (headline), ROUGE-2 and ROUGE-L across nine extractive and abstractive baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P19-1212.pdf';

const board: Leaderboard = {
  benchmark: 'bigpatent',
  static: 'paper',
  url: 'https://aclanthology.org/P19-1212/',
  feed,
  terms: 'The ACL Anthology publishes the ACL 2019 paper at https://aclanthology.org/P19-1212/.',
  notModels: /^Lead-3$/i,
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 4: ROUGE scores on three large datasets'));
    if (!page) throw new Error('Missing BIGPATENT Table 4');
    const block = page.split('Table 4:')[0];
    const specs: [string, RegExp][] = [
      ['Lead-3', /L\s*EAD\s*-3\s+(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['TextRank', /T\s*EXT\s*R\s*ANK[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['LexRank', /L\s*EX\s*R\s*ANK[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['SumBasic', /S\s*UM\s*BASIC[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['RNN-ext RL', /RNN-\s*EXT\s*RL[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['Seq2Seq', /S\s*EQ\s*2S\s*EQ[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['PointGen', /P\s*OINT\s*G\s*EN\s*\(See[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['PointGen+Cov', /P\s*OINT\s*G\s*EN\s*\+\s*COV[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['SentRewriting', /S\s*ENT\s*R\s*EWRITING[\s\S]*?(?:\d+\.\d+\s+){6}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = block.match(re);
      if (!m) throw new Error('Missing BIGPATENT row for ' + model);
      rows.push({
        model,
        score: Number(m[1]),
        metrics: {
          rouge2: Number(m[2]),
          rougeL: Number(m[3]),
        },
      });
    }
    return checked(rows, 9);
  },
};

export default board;
