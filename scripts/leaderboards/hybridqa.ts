// HybridQA evaluates multi-hop question answering over both Wikipedia tables and linked passages
// (70K QA pairs). Table 5 of the Findings of EMNLP 2020 paper reports Test Total EM (headline),
// Test Total F1, In-Table EM/F1 and In-Passage EM/F1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.findings-emnlp.91.pdf';

const board: Leaderboard = {
  benchmark: 'hybridqa',
  static: 'paper',
  url: 'https://aclanthology.org/2020.findings-emnlp.91/',
  feed,
  terms: 'The ACL Anthology publishes the Findings of EMNLP 2020 paper at https://aclanthology.org/2020.findings-emnlp.91/.',
  parts: {
    inTableEm: { name: 'In-table EM', unit: '%' },
    inPassageEm: { name: 'In-passage EM', unit: '%' },
  },
  stats: {
    f1: { name: 'Total F1', unit: '%', better: 'higher' },
    inTableF1: { name: 'In-table F1', unit: '%', better: 'higher' },
    inPassageF1: { name: 'In-passage F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5: Experimental results of different models'));
    if (!page) throw new Error('Missing HybridQA Table 5');
    const block = page.split('Table 5:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(.+?)\s+(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)\s+(\d+\.\d+)\/(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: m[1].replace(/\s+/g, ' ').trim(),
        score: Number(m[12]),
        metrics: {
          f1: Number(m[13]),
          inTableEm: Number(m[8]),
          inTableF1: Number(m[9]),
          inPassageEm: Number(m[10]),
          inPassageF1: Number(m[11]),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
