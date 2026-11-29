// MRPC paraphrase accuracy/F1 (%) from RoBERTa (Liu et al., 2019, arXiv:1907.11692 Table 4).
import type { Leaderboard } from './types.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { ROBERTA_URL, robertaGlueTaskRows } from '../lib/boards/roberta-glue.ts';

const board: Leaderboard = {
  benchmark: 'mrpc',
  static: 'paper',
  url: ROBERTA_URL,
  feed: ROBERTA_URL,
  terms: PAPER_TERMS,
  fetch: () => robertaGlueTaskRows('MRPC'),
};

export default board;
