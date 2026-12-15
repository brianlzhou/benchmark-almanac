import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Section 5.1 and Table 4 (S5.T4), rows 4–18, all three task columns. See Table 1 and paragraphs 41, 55, 58, 61–68 and 86.
const rows: PaperComponents[] = [
  {
    model: 'CatBoost TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, TF-IDF features',
    metrics: { binary: 29.4, family: 5.47, fineGrained: 22.45 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'CatBoost AST (AICD Bench classifier)',
    setting: 'Task-specific training, AST features',
    metrics: { binary: 18.02, family: 7.78, fineGrained: 14.59 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'CatBoost AST & TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, AST & TF-IDF features',
    metrics: { binary: 18.02, family: 0.12, fineGrained: 3.09 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'SVM TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, TF-IDF features',
    metrics: { binary: 43.05, family: 5.44, fineGrained: 21.28 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'SVM AST (AICD Bench classifier)',
    setting: 'Task-specific training, AST features',
    metrics: { binary: 18.02, family: 5.99, fineGrained: 3.43 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'SVM AST & TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, AST & TF-IDF features',
    metrics: { binary: 18.02, family: 1.38, fineGrained: 5.82 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'Logistic Regression TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, TF-IDF features',
    metrics: { binary: 37.1, family: 5.45, fineGrained: 20.64 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'Logistic Regression AST (AICD Bench classifier)',
    setting: 'Task-specific training, AST features',
    metrics: { binary: 18.02, family: 5.44, fineGrained: 3.18 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'Logistic Regression AST & TF-IDF (AICD Bench classifier)',
    setting: 'Task-specific training, AST & TF-IDF features',
    metrics: { binary: 18.02, family: 1.09, fineGrained: 5.23 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'CodeBERT (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 28.64, family: 23.71, fineGrained: 55.6 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'CodeT5+ (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 28.08, family: 5.43, fineGrained: 52.76 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'ModernBERT (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 30.61, family: 32.84, fineGrained: 61.65 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'RoBERTa (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 31.88, family: 17.52, fineGrained: 52.05 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'UnixCoder (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 25.51, family: 26.64, fineGrained: 54.21 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
  {
    model: 'DeBERTa-v3 (AICD Bench classifier)',
    setting: 'Task-specific training, 3 epochs, batch size 64, 512-token window',
    metrics: { binary: 34.13, family: 12.08, fineGrained: 54.65 },
    link: 'https://arxiv.org/html/2602.02079#S5.T4',
  },
];

const board: Leaderboard = {
  benchmark: 'aicd-bench',
  url: 'https://arxiv.org/abs/2602.02079',
  feed: 'https://arxiv.org/html/2602.02079',
  terms: 'Results from arXiv:2602.02079.',
  static: 'paper',
  headline:
    'We average the three published task macro F1 percentages equally for each detector trained and evaluated on all three AICD Bench tasks.',
  parts: {
    binary: { name: 'Robust binary classification', unit: '%', better: 'higher', group: 'Macro F1' },
    family: { name: 'Model family attribution', unit: '%', better: 'higher', group: 'Macro F1' },
    fineGrained: {
      name: 'Fine-grained human-machine classification',
      unit: '%',
      better: 'higher',
      group: 'Macro F1',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'e8de7eccbda79526bda67c8a4e736ba98d48a3c6e2a283c106e288ed81b17a29',
      completePaperScores(rows, { kind: 'mean', keys: ['binary', 'family', 'fineGrained'] }),
    );
  },
};
export default board;
