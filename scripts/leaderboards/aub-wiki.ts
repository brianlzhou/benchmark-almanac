import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { boundedNumber, publishedGrid, requireTable } from '../lib/boards/published-grid.ts';

const paper = '2612.24203';
const feed = 'https://arxiv.org/html/' + paper;
const names = ['Qwen3.5-4B', 'Qwen3.5-9B', 'Qwen3.5-27B', 'Gemma 4 12B', 'Phi-4 14B'];

function interval(cell: string) {
  const match = /^(\d\.\d{2}) \[(\d\.\d{2}), (\d\.\d{2})\]$/.exec(cell);
  requireTable(match, paper);
  const [value, low, high] = match.slice(1).map(v => boundedNumber(v, 1));
  requireTable(low <= value && value <= high, paper);
  return { value, low, high };
}

export default {
  benchmark: 'aub-wiki', static: 'paper', feed, url: feed + '#A5.T14', terms: PAPER_TERMS,
  headline: 'Table 14 reports how well the probability of answering “yes” distinguishes 2,158 ambiguous questions from 1,425 controls. The authors report AUROC and 95% bootstrap intervals.',
  aliases: { 'Phi-4 14B': 'phi-4' },
  parts: {
    two: { name: 'Two interpretations', unit: 'score' },
    threeFour: { name: 'Three or four interpretations', unit: 'score' },
    fivePlus: { name: 'Five to 15 interpretations', unit: 'score' },
  },
  stats: {
    semanticEntropy: { name: 'Semantic entropy AUROC', unit: 'score', better: 'higher' },
    oneMinusTrue: { name: 'One minus P(True) AUROC', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    const rows = publishedGrid(html, paper, 'A5.T14', 'coverage-matched single-interpretation controls on the full release', 7, 7);
    requireTable(rows[0][1] === 'answer-based' && rows[0][3] === 'ambiguity probe, by count' &&
      rows[1].join('|') === 'model|SE|1-P(True)|all|2|3–4|5–15', paper);
    return rows.slice(2).map(([model, ...values], index) => {
      requireTable(model === names[index], paper);
      const metrics: Record<string, number> = {};
      const columns = ['semanticEntropy', 'oneMinusTrue', 'all', 'two', 'threeFour', 'fivePlus'];
      const estimates = values.map(interval);
      for (const [i, key] of columns.entries()) {
        if (key === 'all') continue;
        const { value, low, high } = estimates[i];
        metrics[key] = value;
        metrics[key + 'Low'] = low;
        metrics[key + 'High'] = high;
      }
      const { value: score, low, high } = estimates[2];
      return { model, score, low, high, metrics };
    });
  },
} satisfies Leaderboard;
