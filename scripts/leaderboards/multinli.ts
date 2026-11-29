// MultiNLI matched and mismatched accuracy (%) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'natural_language_inference.md';

const board: Leaderboard = {
  benchmark: 'multinli',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  parts: {
    mismatched: { name: 'Mismatched (cross-genre)', group: 'Split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### MultiNLI');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const matched = parseFirstNum(r.cells[1]);
      if (matched === undefined) continue;
      const mismatched = parseFirstNum(r.cells[2]);
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: matched,
        link: r.link,
        ...(mismatched !== undefined ? { metrics: { mismatched } } : {}),
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 4) throw new Error(`MultiNLI parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
