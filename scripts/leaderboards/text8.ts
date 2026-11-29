// text8 character language modeling bits per character (lower is better) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum, parseParamsBillions,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'language_modeling.md';

const board: Leaderboard = {
  benchmark: 'text8',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### Text8');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const bpc = parseFirstNum(r.cells[1]);
      if (bpc === undefined) continue;
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: bpc,
        params: parseParamsBillions(r.cells[2]),
        link: r.link,
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 8) throw new Error(`text8 parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
