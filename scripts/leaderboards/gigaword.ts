// Gigaword abstractive summarization (ROUGE-L headline with ROUGE-1 and ROUGE-2 stats) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'summarization.md';

const board: Leaderboard = {
  benchmark: 'gigaword',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  stats: {
    rouge1: { name: 'ROUGE-1 score', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2 score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### Gigaword');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const r1 = parseFirstNum(r.cells[1]);
      const r2 = parseFirstNum(r.cells[2]);
      const rl = parseFirstNum(r.cells[3]);
      if (rl === undefined) continue;
      const metrics: Record<string, number> = {};
      if (r1 !== undefined) metrics.rouge1 = r1;
      if (r2 !== undefined) metrics.rouge2 = r2;
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: rl,
        link: r.link,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 10) throw new Error(`Gigaword parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
