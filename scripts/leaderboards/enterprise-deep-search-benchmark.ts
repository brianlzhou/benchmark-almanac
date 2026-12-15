import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2, p. 7, and Table 5, p. 12, Avg. column. Evaluation Metrics, Section 4.1, p. 6. Appendix A.1–A.3, pp. 11–12.
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    setting: 'Zero-shot, no retrieval',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 4.55,
    metrics: { content: 18.19, people: 0.0, customer: 0.0, artifact: 0.0, unanswerable: 88.7 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'Vector',
    setting: 'Full pool, k = 20',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 16.77,
    metrics: { content: 30.61, people: 16.05, customer: 0.0, artifact: 20.42, unanswerable: 28.76 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'Hybrid',
    setting: 'Full pool, k = 20',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 20.61,
    metrics: { content: 34.87, people: 18.54, customer: 0.0, artifact: 29.02, unanswerable: 25.32 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'Raptor',
    setting: 'Full pool, k = 20',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 14.77,
    metrics: { content: 31.42, people: 12.68, customer: 0.0, artifact: 14.98, unanswerable: 47.82 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'GraphRAG',
    setting: 'Full pool, k = 20, drift mode',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 10.31,
    metrics: { content: 28.27, people: 9.46, customer: 0.0, artifact: 3.49, unanswerable: 63.41 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'HippoRAG 2',
    setting: 'Full pool, k = 20',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 17.21,
    metrics: { content: 39.35, people: 11.38, customer: 0.0, artifact: 18.12, unanswerable: 52.07 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'Proposition-Graph RAG',
    setting: 'Full pool, k = 20',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 17.25,
    metrics: { content: 35.78, people: 14.59, customer: 0.0, artifact: 18.61, unanswerable: 45.49 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 32.96,
    metrics: { content: 32.22, people: 23.45, customer: 41.35, artifact: 34.81, unanswerable: 23.03 },
  },
  {
    model: 'o4-mini',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 28.48,
    metrics: { content: 35.25, people: 27.19, customer: 24.54, artifact: 26.94, unanswerable: 6.01 },
  },
  {
    model: 'DeepSeek-R1 (snapshot unspecified)',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 18.95,
    metrics: { content: 32.44, people: 18.73, customer: 6.16, artifact: 18.47, unanswerable: 34.33 },
  },
  {
    model: 'Llama-3.1-405B-Instruct',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 25.32,
    metrics: { content: 27.84, people: 18.23, customer: 33.17, artifact: 22.03, unanswerable: 40.06 },
  },
  {
    model: 'Llama-3.1-70B-Instruct',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 22.74,
    metrics: { content: 25.44, people: 13.71, customer: 33.1, artifact: 18.7, unanswerable: 41.06 },
  },
  {
    model: 'Llama-4-Maverick-17B-128E-Instruct',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 29.02,
    metrics: { content: 33.01, people: 22.74, customer: 30.18, artifact: 30.16, unanswerable: 57.22 },
  },
  {
    model: 'DeepSeek-V3 (snapshot unspecified)',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 24.02,
    metrics: { content: 36.17, people: 26.62, customer: 5.87, artifact: 27.42, unanswerable: 23.18 },
  },
  {
    model: 'Gemini-2.5-Flash (snapshot unspecified)',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, 1 attempt, up to 20 tool calls, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=7',
    score: 25.41,
    metrics: { content: 31.54, people: 23.32, customer: 21.22, artifact: 25.55, unanswerable: 63.66 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'ReAct',
    setting: 'Full pool, 131K context, k = 20, up to 5 attempts, up to 20 tool calls per attempt, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=12',
    score: 36.74,
    metrics: { content: 34.05, people: 28.26, customer: 45.33, artifact: 39.32, unanswerable: 20.6 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'ReAct',
    setting:
      'Full pool, 131K context, k = 20, up to 10 attempts, up to 20 tool calls per attempt, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=12',
    score: 37.14,
    metrics: { content: 34.43, people: 28.19, customer: 45.6, artifact: 40.34, unanswerable: 20.03 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'ReAct',
    setting:
      'Full pool, 131K context, k = 20, up to 20 attempts, up to 20 tool calls per attempt, hybrid fallback',
    link: 'https://arxiv.org/pdf/2506.23139#page=12',
    score: 37.29,
    metrics: { content: 33.21, people: 28.83, customer: 46.41, artifact: 40.71, unanswerable: 19.17 },
  },
];

const board: Leaderboard = {
  benchmark: 'enterprise-deep-search-benchmark',
  url: 'https://arxiv.org/abs/2506.23139',
  feed: 'https://arxiv.org/pdf/2506.23139',
  terms: 'Results from arXiv:2506.23139.',
  static: 'paper',
  headline:
    'HERB reports the mean of one content rating and three search F1 scores for 815 answerable queries, with detection of 699 unanswerable queries shown separately.',
  harnesses: 'system',
  parts: {
    content: {
      name: 'Content rating',
      unit: 'score',
      better: 'higher',
      note: 'GPT-4o rates factual accuracy and relevance on a 1 to 100 scale.',
    },
    people: { name: 'People search F1', unit: '%', better: 'higher' },
    customer: { name: 'Customer search F1', unit: '%', better: 'higher' },
    artifact: { name: 'Artifact search F1', unit: '%', better: 'higher' },
    unanswerable: {
      name: 'Unanswerable queries',
      unit: '%',
      better: 'higher',
      note: 'The authors report detection of the 699 unanswerable queries separately from their primary average.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '5c7079d4a1cf6d0898766315dd94d9515a2cedaa4f98f58c486bbf2c50384190', rows);
  },
};
export default board;
