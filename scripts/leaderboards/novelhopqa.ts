import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// NovelHopQA v2, Appendix F Table 13, Avg. row, PDF p. 14. Section 5 and Table 3 on p. 4.
const rows: LeaderboardRow[] = [
  {
    model: 'o1',
    score: 54.74,
    metrics: { hop1: 62.43, hop2: 56.03, hop3: 52.13, hop4: 48.35 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 53.27,
    metrics: { hop1: 60.87, hop2: 54.78, hop3: 50.37, hop4: 47.05 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'GPT-4o-mini',
    score: 45.05,
    metrics: { hop1: 49.18, hop2: 46.27, hop3: 43.78, hop4: 40.97 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'Gemini 2.5 Pro (snapshot unspecified)',
    score: 56.21,
    metrics: { hop1: 63.14, hop2: 57.36, hop3: 54.04, hop4: 50.31 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'Gemini 2.0 Flash (snapshot unspecified)',
    score: 48.75,
    metrics: { hop1: 55.03, hop2: 49.86, hop3: 46.47, hop4: 43.63 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'Gemini 2.0 Flash Lite',
    score: 40.11,
    metrics: { hop1: 43.92, hop2: 39.29, hop3: 40.68, hop4: 36.57 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
  },
  {
    model: 'LLaMa-3.3-70B-Instruct',
    score: 43.92,
    metrics: { hop1: 48.23, hop2: 44.69, hop3: 42.93, hop4: 39.83 },
    setting: 'RAG, top 7 chunks',
    harness: 'NovelHopQA RAG (bge-large-en and FAISS)',
    link: 'https://arxiv.org/html/2506.02000#A6.T13',
    params: 70,
  },
];

const board: Leaderboard = {
  benchmark: 'novelhopqa',
  url: 'https://arxiv.org/abs/2506.02000',
  feed: 'https://arxiv.org/html/2506.02000',
  terms: 'Results from arXiv:2506.02000.',
  static: 'paper',
  headline:
    'Table 13 reports average accuracy across all four hop depths with retrieval over the full novel. Each system uses the same top-seven retrieval setting.',
  harnesses: 'system',
  parts: {
    hop1: { name: '1 hop', unit: '%', better: 'higher', group: 'Hop depth' },
    hop2: { name: '2 hops', unit: '%', better: 'higher', group: 'Hop depth' },
    hop3: { name: '3 hops', unit: '%', better: 'higher', group: 'Hop depth' },
    hop4: { name: '4 hops', unit: '%', better: 'higher', group: 'Hop depth' },
  },
  async fetch() {
    return paperChartRows(board.feed, 'c066e88c0ca09c4d045664390e49229d40d4037508d40509d5db2a58b13742f8', rows);
  },
};
export default board;
