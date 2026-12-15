import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Trewartha et al., Patterns 3, 100488, Figure 5, PDF p. 8, bottom two rows, DES and MOR.
const rows: PaperComponents[] = [
  { model: 'BiLSTM (materials embeddings)', metrics: { des: 53, desci: 13, mor: 90, morci: 2 }, trials: 16 },
  { model: 'BERT-base uncased (AuNP CRF)', metrics: { des: 0, desci: 0, mor: 82, morci: 5 }, trials: 16 },
  { model: 'SciBERT uncased (AuNP CRF)', metrics: { des: 29, desci: 15, mor: 90, morci: 5 }, trials: 16 },
  { model: 'MatBERT uncased (AuNP CRF)', metrics: { des: 67, desci: 14, mor: 92, morci: 3 }, trials: 16 },
];

const board: Leaderboard = {
  benchmark: 'matbert-aunp-ner',
  url: 'https://perssongroup.lbl.gov/papers/trewartha_quantifying_advantage_2022.pdf',
  feed: 'https://perssongroup.lbl.gov/papers/trewartha_quantifying_advantage_2022.pdf',
  terms:
    'The result source is Trewartha et al., Patterns 3, 100488, Figure 5, page 8, bottom two rows, DES and MOR.',
  static: 'paper',
  headline:
    'We average F1 across the two AuNP entity classes with equal weight. We convert the reported F1 values from fractions to percentages. This is macro F1.',
  parts: {
    des: { name: 'Descriptive span F1', unit: '%', better: 'higher' },
    mor: { name: 'Morphological span F1', unit: '%', better: 'higher' },
  },
  stats: {
    desci: {
      name: 'Descriptive F1, reported ±',
      unit: '%',
      note: 'Half-width in percentage points. The paper reports 95% confidence intervals across 16 seeds.',
    },
    morci: {
      name: 'Morphological F1, reported ±',
      unit: '%',
      note: 'Half-width in percentage points. The paper reports 95% confidence intervals across 16 seeds.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '3e73c54fb38a1872d97275ee16e4cd8a8505977cadab7bdd253963d26376978c',
      completePaperScores(rows, { kind: 'mean', keys: ['des', 'mor'] }),
    );
  },
};
export default board;
