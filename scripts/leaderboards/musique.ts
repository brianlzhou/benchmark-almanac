// MuSiQue (Multihop Questions via Single-hop Question Composition) tests 2-to-4-hop reading
// comprehension with reduced shortcut cheatability. Table 5 of the TACL 2022 paper reports
// test-set Answer F1 (headline) and Support F1 on MuSiQue-Ans, plus MuSiQue-Full scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.tacl-1.31.pdf';

const board: Leaderboard = {
  benchmark: 'musique',
  static: 'paper',
  url: 'https://aclanthology.org/2022.tacl-1.31/',
  feed,
  terms: 'The ACL Anthology publishes the TACL 2022 paper at https://aclanthology.org/2022.tacl-1.31/.',
  stats: {
    supportF1: { name: 'Support F1 (Ans)', unit: '%', better: 'higher' },
    fullAnswerF1: { name: 'Full Answer+Sufficiency F1', unit: '%', better: 'higher' },
    fullSupportF1: { name: 'Full Support+Sufficiency F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5:') && p.includes('An+Sf'));
    if (!page) throw new Error('Missing MuSiQue Table 5');
    const specs: [string, RegExp][] = [
      ['EE (End-to-End)', /\bEE\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['SA (Select+Answer)', /\bSA\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['Ex(EE) (Step-by-step)', /\bEx\(EE\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['Ex(SA) (Step-by-step)', /\bEx\(SA\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['1-Para (Artifact)', /\b1-Para\s+(\d+\.\d+)\s+[—-]\s+(\d+\.\d+)\s+[—-]/],
      ['C-only (Artifact)', /\bC-only\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/],
      ['Q-only (Artifact)', /\bQ-only\s+(\d+\.\d+)\s+[—-]\s+(\d+\.\d+)\s+[—-]/],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, re] of specs) {
      const m = page.match(re);
      if (!m) throw new Error('Missing MuSiQue Table 5 row for ' + model);
      const metrics: Record<string, number> = {};
      if (m.length >= 5) {
        metrics.supportF1 = Number(m[2]);
        metrics.fullAnswerF1 = Number(m[3]);
        metrics.fullSupportF1 = Number(m[4]);
      } else {
        metrics.fullAnswerF1 = Number(m[2]);
      }
      rows.push({ model, score: Number(m[1]), metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
