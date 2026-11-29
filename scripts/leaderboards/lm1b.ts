// One Billion Word Benchmark (LM1B) test perplexity (lower is better) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum, parseParamsBillions,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'language_modeling.md';

const board: Leaderboard = {
  benchmark: 'lm1b',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### 1B Words / Google Billion Word benchmark');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const testPpl = parseFirstNum(r.cells[1]);
      if (testPpl === undefined) continue;
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: testPpl,
        params: parseParamsBillions(r.cells[2]),
        link: r.link,
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`LM1B parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
