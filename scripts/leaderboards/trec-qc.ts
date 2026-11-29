// TREC Question Classification test error rate (%) from sebastianruder/NLP-progress (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'text_classification.md';

const board: Leaderboard = {
  benchmark: 'trec-qc',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### TREC');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const err = parseFirstNum(r.cells[1]);
      if (err === undefined) continue;
      rows.push({ model: cleanModelLabel(r.cells[0]), score: err, link: r.link });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`TREC parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
