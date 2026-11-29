// Penn Treebank word-level language modeling test perplexity (lower is better) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum, parseParamsBillions,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'language_modeling.md';

const board: Leaderboard = {
  benchmark: 'penn-treebank',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  stats: {
    valPpl: { name: 'Validation perplexity', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### Penn Treebank');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const valPpl = parseFirstNum(r.cells[1]);
      const testPpl = parseFirstNum(r.cells[2]);
      if (testPpl === undefined) continue;
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: testPpl,
        params: parseParamsBillions(r.cells[3]),
        link: r.link,
        ...(valPpl !== undefined ? { metrics: { valPpl } } : {}),
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 10) throw new Error(`Penn Treebank parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
