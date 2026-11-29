// COGS (Compositional Generalization Challenge based on Semantic Interpretation) tests
// out-of-distribution structural and lexical compositional generalization across 21,000 examples.
// Table 2 of the EMNLP 2020 paper reports Dev, Test and Generalization accuracy (0-1, ± std over
// 5 random seeds), converted here to percentages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.emnlp-main.731.pdf';

const pct = (s: string) => Number((Number(s) * 100).toFixed(1));

const board: Leaderboard = {
  benchmark: 'cogs',
  static: 'paper',
  url: 'https://aclanthology.org/2020.emnlp-main.731/',
  feed,
  terms: 'The ACL Anthology publishes the EMNLP 2020 paper at https://aclanthology.org/2020.emnlp-main.731/.',
  stats: {
    test: { name: 'In-distribution test accuracy', unit: '%', better: 'higher' },
    dev: { name: 'Dev accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('\f').find((p) => p.includes('Table 2: Average accuracy of tested models'));
    if (!page) throw new Error('Missing COGS Table 2');
    const block = page.split('Table 2:')[0];
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/\b(Transformer|LSTM \(Bi\)|LSTM \(Uni\))\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\(±\s*(\d+\.\d+)\)/);
      if (!m) continue;
      rows.push({
        model: m[1],
        score: pct(m[4]),
        trials: 5,
        metrics: {
          std: pct(m[5]),
          dev: pct(m[2]),
          test: pct(m[3]),
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
