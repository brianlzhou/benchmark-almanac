// The original FQuAD test has 2,189 questions. The next revision tests 5,594.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2002.06071v1';
function percentage(text: string) {
  const n = numberCell(text);
  if (n < 0 || n > 100) throw new Error('Invalid FQuAD percentage');
  return n;
}

export function originalFquad(html: string): LeaderboardRow[] {
  const matches = paperTables(html).map(grid).filter(t =>
    t[1]?.join('|') === '||FQuAD-test|FQuAD-test|SQuAD-dev-fr|SQuAD-dev-fr' &&
    t[2]?.join('|') === 'Model|Training data|F1|EM|F1|EM');
  if (matches.length !== 1 || matches[0].length !== 8 || matches[0][3][0] !== 'Human Performance') {
    throw new Error('Expected FQuAD v1 Table 8');
  }
  const training = ['FQuAD', 'SQuAD-fr-train', 'FQuAD + SQuAD-fr-train', 'FQuAD'];
  return checked(matches[0].slice(4).map((r, i) => {
    const [model, data, f1, em] = r;
    if (r.length !== 6 || model !== (i < 3 ? 'CamemBERTQA' : 'FlauBERT LARGE') || data !== training[i]) {
      throw new Error('FQuAD v1 model or training set changed');
    }
    // The last two numbers are for a separate translated SQuAD evaluation.
    return { model, setting: 'Trained on ' + data, score: percentage(f1), metrics: { exactMatch: percentage(em) } };
  }), 4);
}

const board: Leaderboard = {
  benchmark: 'fquad', static: 'paper', url: feed + '#S7.T8', feed, terms: PAPER_TERMS,
  stats: { exactMatch: { name: 'Test exact match', unit: '%', better: 'higher' } },
  async fetch() { return originalFquad(await paperHtml(feed)); },
};
export default board;
