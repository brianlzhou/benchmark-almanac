// OntoNotes 5.0 English NER F1 (%) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'named_entity_recognition.md';

const board: Leaderboard = {
  benchmark: 'ontonotes-5',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### Ontonotes v5 (English)');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const score = parseFirstNum(r.cells[1]);
      if (score === undefined) continue;
      rows.push({ model: cleanModelLabel(r.cells[0]), score, link: r.link });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`OntoNotes 5.0 parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
