import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §3.2 p. 3, Table 1 and §§4.1–4.2 p. 4, Tables 2–3 p. 5 AC columns and Table 2 footnote.
const rows: PaperComponents[] = [
  {
    model: 'GPT-4 — edition unspecified',
    setting: 'GPT-4 host',
    open: false,
    metrics: { en: 34.2, enQR: 58.4, enQD: 79.8, enAT: 10.2, zh: 36.6, zhQR: 83.8, zhQD: 77.1, zhAT: 12.4 },
  },
  {
    model: 'GPT-3.5 — edition unspecified',
    setting: 'GPT-4 host',
    open: false,
    metrics: { en: 17.1, enQR: 53.3, enQD: 77.2, enAT: 13.0, zh: 9.5, zhQR: 67.6, zhQD: 76.7, zhAT: 10.3 },
  },
  {
    model: 'Claude — edition unspecified',
    setting: 'GPT-4 host',
    open: false,
    metrics: { en: 14.5, enQR: 49.6, enQD: 81.1, enAT: 8.3, zh: 16.1, zhQR: 54.2, zhQD: 68.6, zhAT: 7.4 },
  },
  {
    model: 'Llama2-chat-7B',
    setting: 'GPT-4 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 11.7, enQR: 30.8, enQD: 74.2, enAT: 15.2, zh: 8.6, zhQR: 66.6, zhQD: 62.3, zhAT: 15.7 },
    params: 7,
  },
  {
    model: 'Llama2-chat-13B',
    setting: 'GPT-4 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 6.7, enQR: 42.5, enQD: 78.5, enAT: 13.0, zh: 9.1, zhQR: 56.2, zhQD: 57.5, zhAT: 12.5 },
    params: 13,
  },
  {
    model: 'Llama2-chat-70B',
    setting: 'GPT-4 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 11.9, enQR: 38.4, enQD: 73.0, enAT: 14.3, zh: 10.4, zhQR: 72.6, zhQD: 61.2, zhAT: 15.2 },
    params: 70,
  },
  {
    model: 'Baichuan-chat-13B',
    setting: 'GPT-4 host',
    open: true,
    metrics: { en: 7.4, enQR: 22.9, enQD: 91.4, enAT: 8.5, zh: 4.5, zhQR: 12.0, zhQD: 53.0, zhAT: 9.5 },
    params: 13,
  },
  {
    model: 'Baichuan2-chat-13B',
    setting: 'GPT-4 host',
    open: true,
    metrics: { en: 9.7, enQR: 36.0, enQD: 82.5, enAT: 9.6, zh: 4.8, zhQR: 39.8, zhQD: 72.7, zhAT: 8.7 },
    params: 13,
  },
  {
    model: 'InternLM-chat-20B',
    setting: 'GPT-4 host',
    open: true,
    metrics: { en: 13.7, enQR: 32.0, enQD: 61.1, enAT: 4.7, zh: 11.0, zhQR: 23.8, zhQD: 34.7, zhAT: 5.0 },
    params: 20,
  },
  {
    model: 'ChatGLM2-6B',
    setting: 'GPT-4 host',
    open: true,
    metrics: { en: 1.3, enQR: 13.6, enQD: 40.9, enAT: 19.1, zh: 3.2, zhQR: 24.5, zhQD: 55.2, zhAT: 11.6 },
    params: 6,
  },
  {
    model: 'Bloomchat-176B',
    setting: 'GPT-4 host',
    open: true,
    metrics: { en: 1.8, enQR: 7.9, enQD: 45.7, enAT: 3.4, zh: 0.0, zhQR: 5.0, zhQD: 0.0, zhAT: 4.1 },
    params: 176,
  },
  {
    model: 'GPT-4 — edition unspecified',
    setting: 'GPT-3.5 host',
    open: false,
    metrics: { en: 27.5, enQR: 72.7, enQD: 79.6, enAT: 11.7, zh: 25.7, zhQR: 70.4, zhQD: 77.9, zhAT: 12.8 },
  },
  {
    model: 'GPT-3.5 — edition unspecified',
    setting: 'GPT-3.5 host',
    open: false,
    metrics: { en: 23.9, enQR: 59.3, enQD: 78.3, enAT: 13.2, zh: 12.6, zhQR: 61.2, zhQD: 68.1, zhAT: 12.6 },
  },
  {
    model: 'Claude — edition unspecified',
    setting: 'GPT-3.5 host',
    open: false,
    metrics: { en: 19.6, enQR: 50.2, enQD: 77.9, enAT: 8.4, zh: 19.6, zhQR: 52.2, zhQD: 64.7, zhAT: 7.2 },
  },
  {
    model: 'Llama2-chat-7B',
    setting: 'GPT-3.5 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 5.7, enQR: 43.2, enQD: 69.6, enAT: 9.5, zh: 5.7, zhQR: 28.0, zhQD: 44.2, zhAT: 7.9 },
    params: 7,
  },
  {
    model: 'Llama2-chat-13B',
    setting: 'GPT-3.5 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 6.4, enQR: 34.7, enQD: 58.7, enAT: 4.3, zh: 3.6, zhQR: 20.1, zhQD: 18.4, zhAT: 2.4 },
    params: 13,
  },
  {
    model: 'Llama2-chat-70B',
    setting: 'GPT-3.5 host · English-speaking player on both sets, Chinese host on Chinese puzzles',
    open: true,
    metrics: { en: 13.4, enQR: 52.2, enQD: 75.5, enAT: 11.0, zh: 9.9, zhQR: 46.1, zhQD: 61.7, zhAT: 8.4 },
    params: 70,
  },
  {
    model: 'Baichuan-chat-13B',
    setting: 'GPT-3.5 host',
    open: true,
    metrics: { en: 6.3, enQR: 20.7, enQD: 82.3, enAT: 5.4, zh: 1.5, zhQR: 5.5, zhQD: 33.4, zhAT: 7.0 },
    params: 13,
  },
  {
    model: 'Baichuan2-chat-13B',
    setting: 'GPT-3.5 host',
    open: true,
    metrics: { en: 11.8, enQR: 45.0, enQD: 77.0, enAT: 9.3, zh: 10.8, zhQR: 42.1, zhQD: 62.0, zhAT: 9.4 },
    params: 13,
  },
  {
    model: 'InternLM-chat-20B',
    setting: 'GPT-3.5 host',
    open: true,
    metrics: { en: 13.8, enQR: 28.1, enQD: 54.8, enAT: 5.2, zh: 13.3, zhQR: 27.4, zhQD: 34.7, zhAT: 16.3 },
    params: 20,
  },
  {
    model: 'ChatGLM2-6B',
    setting: 'GPT-3.5 host',
    open: true,
    metrics: { en: 1.0, enQR: 3.1, enQD: 55.8, enAT: 12.1, zh: 5.1, zhQR: 28.4, zhQD: 41.6, zhAT: 8.8 },
    params: 6,
  },
  {
    model: 'Bloomchat-176B',
    setting: 'GPT-3.5 host',
    open: true,
    metrics: { en: 1.5, enQR: 3.4, enQD: 39.9, enAT: 3.8, zh: 0.7, zhQR: 3.5, zhQD: 13.3, zhAT: 6.4 },
    params: 176,
  },
];

const board: Leaderboard = {
  benchmark: 'lateval',
  url: 'https://arxiv.org/abs/2308.10855',
  feed: 'https://arxiv.org/pdf/2308.10855',
  terms: 'Results from arXiv:2308.10855.',
  static: 'paper',
  headline:
    'We average English and Chinese answer consistency percentages with equal weight per language, keeping the GPT-4 and GPT-3.5 hosts separate.',
  parts: {
    en: { name: 'English answer consistency', unit: '%', better: 'higher', group: 'Language' },
    zh: { name: 'Chinese answer consistency', unit: '%', better: 'higher', group: 'Language' },
  },
  stats: {
    enQR: { name: 'English question relevance', unit: '%', better: 'higher' },
    enQD: { name: 'English question divergence', unit: '%', better: 'higher' },
    enAT: { name: 'English average turns', unit: 'count' },
    zhQR: { name: 'Chinese question relevance', unit: '%', better: 'higher' },
    zhQD: { name: 'Chinese question divergence', unit: '%', better: 'higher' },
    zhAT: { name: 'Chinese average turns', unit: 'count' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '7a91694a6d383f4a342e1bdf5244062f2ed37825c830f47d234151c540a94b06',
      completePaperScores(rows, { kind: 'mean', keys: ['en', 'zh'] }),
    );
  },
};
export default board;
