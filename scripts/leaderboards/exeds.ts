// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-neo-125M',
    score: 1.5,
    setting: 'JuiCe fine-tuning',
    params: 0.125,
    metrics: { bleu: 3.4, codeBleu: 17.2, em: 0.0 },
  },
  {
    model: 'GPT-neo-1.3B',
    score: 10.7,
    setting: 'JuiCe fine-tuning',
    params: 1.3,
    metrics: { bleu: 9.2, codeBleu: 26.2, em: 0.0 },
  },
  {
    model: 'GPT-neo-2.7B',
    score: 13.3,
    setting: 'JuiCe fine-tuning',
    params: 2.7,
    metrics: { bleu: 9.1, codeBleu: 28.8, em: 0.4 },
  },
  {
    model: 'CodeGPT',
    score: 12.7,
    setting: 'JuiCe fine-tuning',
    params: 0.124,
    metrics: { bleu: 26.4, codeBleu: 28.6, em: 1.5 },
  },
  {
    model: 'CodeGPT-adapted',
    score: 13.1,
    setting: 'JuiCe fine-tuning',
    params: 0.124,
    metrics: { bleu: 25.1, codeBleu: 26.8, em: 3.3 },
  },
  {
    model: 'Codex (2022 paper, unspecified version)',
    score: 27.7,
    setting: 'Zero-shot',
    metrics: { bleu: 3.9, codeBleu: 23.5, em: 0.0 },
  },
  {
    model: 'PyMT5',
    score: 19.7,
    setting: 'JuiCe fine-tuning',
    params: 0.374,
    metrics: { bleu: 25.7, codeBleu: 35.8, em: 2.8 },
  },
  {
    model: 'JuPyT5',
    score: 31.6,
    setting: 'JuiCe fine-tuning',
    params: 0.374,
    metrics: { bleu: 35.3, codeBleu: 41.1, em: 6.2 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 5 reports the percentage of ExeDS problems where execution gave the correct output. Only Codex used a zero-shot setting. The other models used fine-tuning on JuiCe.',
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    codeBleu: { name: 'CodeBLEU', unit: 'score', better: 'higher' },
    em: { name: 'Surface-form exact match', unit: '%', better: 'higher' },
  },
  benchmark: 'exeds',
  terms: 'Results from Tables 5 and 8 of arXiv:2211.09374.',
  url: 'https://arxiv.org/abs/2211.09374',
  feed: 'https://arxiv.org/pdf/2211.09374',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '613c47d2eaa8ebf0822e345602ac86374c081cca776cefedca3ca927f4a5b04e', rows);
  },
};
export default board;
