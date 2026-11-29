// Stanford Sentiment Treebank (SST-2) binary accuracy (%) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'sentiment_analysis.md';

const board: Leaderboard = {
  benchmark: 'sst-2',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### SST', 'Binary classification');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const score = parseFirstNum(r.cells[1]);
      if (score === undefined) continue;
      rows.push({ model: cleanModelLabel(r.cells[0]), score, link: r.link });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`SST-2 parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
