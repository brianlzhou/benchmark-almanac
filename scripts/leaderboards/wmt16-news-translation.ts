import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Ding et al., WMT 2016, p. 278, Table 7, Phrase column. Section 2 describes the JHU Moses systems.
const rows: PaperComponents[] = [
  {
    model: 'JHU phrase-based WMT16 submission',
    setting: 'Direction-specific Moses systems',
    metrics: {
      enTU: 9.2,
      tuEN: 12.9,
      enFI: 13.8,
      fiEN: 19.1,
      enRO: 23.5,
      roEN: 32.2,
      enRU: 24,
      ruEN: 27.9,
      enCZ: 23.6,
      czEN: 30.4,
      enGE: 28.3,
      geEN: 34.5,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'wmt16-news-translation',
  url: 'https://aclanthology.org/W16-2310/',
  feed: 'https://aclanthology.org/W16-2310.pdf',
  terms: 'The authors publish these results in the ACL Anthology.',
  static: 'paper',
  headline:
    'We average cased BLEU over the 12 newstest2016 directions. Johns Hopkins used a separate Moses phrase-based system for each direction.',
  harnesses: 'system',
  parts: {
    enTU: { name: 'English to Turkish', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    tuEN: { name: 'Turkish to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enFI: { name: 'English to Finnish', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    fiEN: { name: 'Finnish to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enRO: { name: 'English to Romanian', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    roEN: { name: 'Romanian to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enRU: { name: 'English to Russian', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    ruEN: { name: 'Russian to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enCZ: { name: 'English to Czech', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    czEN: { name: 'Czech to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enGE: { name: 'English to German', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    geEN: { name: 'German to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '0958a301111bb4a17dd2d3e2cad86f0baf0036ff6eef7e128dd4916d3c09523d',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['enTU', 'tuEN', 'enFI', 'fiEN', 'enRO', 'roEN', 'enRU', 'ruEN', 'enCZ', 'czEN', 'enGE', 'geEN'],
      }),
    );
  },
};
export default board;
