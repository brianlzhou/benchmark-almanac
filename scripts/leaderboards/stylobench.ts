import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §§3.1–3.3 and Appendix E.4, Table 9 (A5.T9), all four training settings, Stylo-Literary and Stylo-Blog. Appendix B.3 Table 6 and Appendix F Tables 12–13.
const rows: PaperComponents[] = [
  {
    model: 'RoBERTa · StyloBench · No fine-tuning',
    metrics: { lit: 52.37, blog: 53.87 },
    setting: 'No fine-tuning',
    link: 'https://arxiv.org/html/2510.12476v3#A5.T9',
  },
  {
    model: 'RoBERTa · StyloBench · M4 fine-tuning',
    metrics: { lit: 53.33, blog: 64.77 },
    setting: 'M4 fine-tuning',
    link: 'https://arxiv.org/html/2510.12476v3#A5.T9',
  },
  {
    model: 'RoBERTa · StyloBench · Stylo-Literary fine-tuning',
    metrics: { lit: 99.96, blog: 67.95 },
    setting: 'Stylo-Literary fine-tuning',
    link: 'https://arxiv.org/html/2510.12476v3#A5.T9',
  },
  {
    model: 'RoBERTa · StyloBench · Mixed M4 and Stylo-Literary fine-tuning',
    metrics: { lit: 99.95, blog: 71.94 },
    setting: 'Mixed M4 and Stylo-Literary fine-tuning',
    link: 'https://arxiv.org/html/2510.12476v3#A5.T9',
  },
];

const board: Leaderboard = {
  benchmark: 'stylobench',
  url: 'https://arxiv.org/abs/2510.12476v3',
  feed: 'https://arxiv.org/html/2510.12476',
  terms: 'Results from arXiv:2510.12476.',
  static: 'paper',
  headline:
    'We average the published Stylo-Literary and Stylo-Blog AUROC percentages equally for each RoBERTa training variant in Table 9.',
  parts: {
    lit: { name: 'Stylo-Literary', group: 'Domain', unit: '%', better: 'higher' },
    blog: { name: 'Stylo-Blog', group: 'Domain', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'a9cac50b56b619ab83840270c914b4b0220f30b6b188ad079564408d1b6ebe2c',
      completePaperScores(rows, { kind: 'mean', keys: ['lit', 'blog'] }),
    );
  },
};
export default board;
