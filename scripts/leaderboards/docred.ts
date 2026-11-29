// DocRED evaluates document-level relation extraction across 5,053 Wikipedia documents and 96
// relation types. Table 4 of the ACL 2019 paper reports Test Ign F1 (headline, excluding train
// overlap), Ign AUC, F1 and AUC under Supervised and Weakly Supervised settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P19-1074.pdf';

const board: Leaderboard = {
  benchmark: 'docred',
  static: 'paper',
  url: 'https://aclanthology.org/P19-1074/',
  feed,
  terms: 'The ACL Anthology publishes the ACL 2019 paper at https://aclanthology.org/P19-1074/.',
  stats: {
    ignAuc: { name: 'Ign AUC', unit: '%', better: 'higher' },
    f1: { name: 'Test F1', unit: '%', better: 'higher' },
    auc: { name: 'Test AUC', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 4: Performance of different RE models on DocRED'));
    if (!page) throw new Error('Missing DocRED Table 4');
    const block = page.split('Table 4:')[0];
    const rows: LeaderboardRow[] = [];
    let setting = 'Supervised';
    for (const line of block.split('\n')) {
      if (line.includes('Weakly Supervised Setting')) setting = 'Weakly supervised';
      const m = line.trim().match(/^(CNN|LSTM|BiLSTM|Context-Aware)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: m[1],
        setting,
        score: Number(m[6]),
        metrics: {
          ignAuc: Number(m[7]),
          f1: Number(m[8]),
          auc: Number(m[9]),
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
