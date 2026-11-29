// DUC 2004 Task 1 summarization (ROUGE-1 headline with ROUGE-2 and ROUGE-L stats) from sebastianruder/NLP-progress.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  NLP_PROGRESS_BASE, NLP_PROGRESS_TERMS, NLP_PROGRESS_URL,
  cleanModelLabel, dedupeRows, nlpProgressTable, parseFirstNum,
} from '../lib/boards/nlp-progress.ts';

const FILE = 'summarization.md';

const board: Leaderboard = {
  benchmark: 'duc-2004',
  host: 'NLP-progress',
  url: NLP_PROGRESS_URL,
  feed: NLP_PROGRESS_BASE + FILE,
  terms: NLP_PROGRESS_TERMS,
  stats: {
    rouge2: { name: 'ROUGE-2 score', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await nlpProgressTable(FILE, '### DUC 2004 Task 1');
    const rows: LeaderboardRow[] = [];
    for (const r of raw) {
      const r1 = parseFirstNum(r.cells[1]);
      const r2 = parseFirstNum(r.cells[2]);
      const rl = parseFirstNum(r.cells[3]);
      if (r1 === undefined) continue;
      const metrics: Record<string, number> = {};
      if (r2 !== undefined) metrics.rouge2 = r2;
      if (rl !== undefined) metrics.rougeL = rl;
      rows.push({
        model: cleanModelLabel(r.cells[0]),
        score: r1,
        link: r.link,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`DUC 2004 parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
