// The Space's app.py builds its public table from submissions/baseline/baseline.csv.
// The EX column is execution accuracy on the held-out questions, expressed as a fraction.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/Exploration-Lab/BookSQL-Leaderboard';
const feed = url + '/raw/main/submissions/baseline/baseline.csv';
const board: Leaderboard = {
  benchmark: 'booksql', url, feed,
  terms: 'Exploration Lab publishes the leaderboard in its CC BY-NC-SA 4.0 Hugging Face Space. The public CSV is open to crawlers.',
  headline: 'Execution accuracy on the held-out questions, as a percentage.',
  stats: {
    exact: { name: 'Exact match accuracy', unit: '%', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const rows = parseCsv(await fetchText(feed)).map((r) => {
      const values = ['EX', 'EMA', 'BLEU-4', 'ROUGE-L'].map((k) => {
        const s = r[k]?.trim();
        if (!s || !(+s >= 0 && +s <= 1)) throw new Error('BookSQL: expected fractions in ' + k);
        return Number(s);
      });
      const [ex, exact, bleu4, rougeL] = values;
      return {
        model: r.Method.trim(),
        submitter: r['Submitted By']?.trim(),
        score: ex * 100,
        metrics: { exact: exact * 100, bleu4, rougeL },
      };
    });
    return verifyRows(rows, 5, 'BookSQL');
  },
};
export default board;
