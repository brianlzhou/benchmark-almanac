// FeTaQA (Free-form Table Question Answering) evaluates free-form abstractive question answering
// over Wikipedia tables. Table 6 of the TACL 2022 paper reports test-set sacreBLEU, ROUGE-1/2/L,
// METEOR, BERTScore and BLEURT across pipeline and end-to-end T5 baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.tacl-1.3.pdf';

const board: Leaderboard = {
  benchmark: 'fetaqa',
  static: 'paper',
  url: 'https://aclanthology.org/2022.tacl-1.3/',
  feed,
  terms: 'The ACL Anthology publishes the TACL 2022 paper at https://aclanthology.org/2022.tacl-1.3/.',
  stats: {
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 6: Experiment results on the test split of FeTaQA'));
    if (!page) throw new Error('Missing FeTaQA Table 6');
    const block = page.split('Table 6:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^((?:Pipeline|End-to-End)\s*-\s*[\w-]+(?:\s+[\w-]+)?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([−-]?\d+\.\d+)$/);
      if (!m) continue;
      if (/gold denotation/i.test(m[1])) continue;
      const model = m[1].replace(/^End-to-End\s*-\s*/i, '').replace(/^Pipeline\s*-\s*/i, 'Pipeline ').replace(/\s+/g, ' ').trim();
      rows.push({
        model,
        score: Number(m[2]),
        metrics: {
          rouge1: Number(m[3]),
          rouge2: Number(m[4]),
          rougeL: Number(m[5]),
          meteor: Number(m[6]),
          bertScore: Number(m[7]),
          bleurt: Number(m[8].replace('−', '-')),
        },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
