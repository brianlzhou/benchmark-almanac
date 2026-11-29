// MAVEN (Massive General Domain Event Detection) evaluates event trigger detection across 4,480
// Wikipedia documents and 168 FrameNet-derived event types. Table 5 of the EMNLP 2020 paper
// reports 10-run mean ± std Precision, Recall and F1 (headline) on MAVEN for six models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.emnlp-main.129.pdf';

const board: Leaderboard = {
  benchmark: 'maven',
  static: 'paper',
  url: 'https://aclanthology.org/2020.emnlp-main.129/',
  feed,
  terms: 'The ACL Anthology publishes the EMNLP 2020 paper at https://aclanthology.org/2020.emnlp-main.129/.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 5: The overall trigger classification performance'));
    if (!page) throw new Error('Missing MAVEN Table 5');
    const block = page.split('Table 5:')[0];
    const rows: LeaderboardRow[] = [];
    const pm = '(\\d+\\.\\d+)\\s*±\\s*(\\d+\\.\\d+)';
    const re = new RegExp(`^(DMCNN|BiLSTM\\+CRF|BiLSTM|MOGANED|DMBERT|BERT\\+CRF)\\s+${pm}\\s+${pm}\\s+${pm}\\s+${pm}\\s+${pm}\\s+${pm}$`);
    for (const line of block.split('\n')) {
      const m = line.trim().match(re);
      if (!m) continue;
      rows.push({
        model: m[1],
        score: Number(m[12]),
        trials: 10,
        metrics: {
          std: Number(m[13]),
          precision: Number(m[8]),
          recall: Number(m[10]),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
