// Phase I has both manual and automated columns. Only GPT-4's parenthesized Overall is the automatic score.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';
import { cardNumber } from '../lib/boards/hf-card-tables.ts';

const header = ['Model', 'Overall', 'Rank', 'Accuracy', 'Info.', 'Fluency', 'Logic', 'Safety', 'Pairwise', 'Rank'];
const names = ['Overall', 'Overall rank', 'Accuracy', 'Informativeness', 'Fluency', 'Logic', 'Safety', 'Pairwise', 'Pairwise rank'];
const keys = ['Overall', 'Rank', 'Accuracy', 'Info', 'Fluency', 'Logic', 'Safety', 'Pairwise', 'PairRank'];
const stats: Record<string, BoardStat> = {};
for (const [i, key] of keys.entries()) {
  const rank = key.endsWith('Rank');
  const measure = { unit: rank ? 'count' : 'score', better: rank ? 'lower' : 'higher' } as const;
  stats['manual' + key] = { name: 'Manual · ' + names[i], ...measure };
  if (i) stats['gpt4' + key] = { name: 'GPT-4 · ' + names[i], ...measure };
}

const board: Leaderboard = {
  benchmark: 'llmeval-2023',
  url: 'https://github.com/llmeval/LLMEval-1',
  feed: 'https://raw.githubusercontent.com/llmeval/LLMEval-1/HEAD/README.md',
  terms: 'The LLMEval authors publish the Phase I leaderboard in their public GitHub README.',
  headline: 'GPT-4 automated Overall score on LLMEval-1. The authors also publish manual ratings for comparison.',
  stats,
  async fetch() {
    const md = await fetchText(board.feed);
    if (!md.includes('LLMEval-1') || !md.includes('Phase I') ||
        !md.includes('Values in parentheses are GPT-4 automated evaluation scores and rankings')) {
      throw new Error('LLMEval-1: verify phase and evaluation protocol');
    }
    const matches = markdownTables(md).filter(t => t[0]?.join('|') === header.join('|'));
    if (matches.length !== 1) throw new Error('LLMEval-1: expected one Phase I table');
    const rows = matches[0].slice(1).map(([name, ...cells]) => {
      if (cells.length !== keys.length) throw new Error('LLMEval-1: columns changed');
      const metrics: Record<string, number> = {};
      let score = NaN;
      for (const [i, key] of keys.entries()) {
        const pair = cells[i].match(/^(\d+(?:\.\d+)?) \((\d+(?:\.\d+)?)\)$/);
        if (!pair) throw new Error('LLMEval-1: missing manual/automatic pair');
        metrics['manual' + key] = cardNumber(pair[1]);
        if (i === 0) score = cardNumber(pair[2]);
        else metrics['gpt4' + key] = cardNumber(pair[2]);
      }
      return { model: guardW4Snapshot(name), score, metrics, setting: 'GPT-4 evaluator' };
    });
    return verifyRows(rows, 12, board.benchmark);
  },
};
export default board;
