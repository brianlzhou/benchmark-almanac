import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { boundedNumber, publishedGrid, requireTable } from '../lib/boards/published-grid.ts';

const paper = '2612.23759';
const feed = 'https://arxiv.org/html/' + paper;
const settings = ['Closed-book', 'OKF', 'RAG', 'Hybrid', 'CR-RAG'];
const models = [
  'GPT-6.1 Sol', 'Claude Sonnet 5.5', 'Gemini 3.8 Flash', 'GPT-6 Luna', 'Claude Haiku 5.5',
  'Gemini 3.5 Flash-Lite', 'Gemma-4-31B-IT', 'Qwen3.6-27B', 'Qwen3.8-27B', 'gpt-oss-120B',
];

export default {
  benchmark: 'smf-bench', static: 'paper', feed, url: feed + '#A2.T1', terms: PAPER_TERMS,
  headline: 'Table B.1 reports the mean of six level scores for each model and reading condition. Table 4 repeats each overall score and major-error rate.',
  parts: {
    l1: { name: 'L1, single choice' }, l1Open: { name: 'L1 without choices' },
    l2: { name: 'L2, multiple selections' }, l3a: { name: 'L3a, numerical answers' },
    l3b: { name: 'L3b, multistep calculations' }, l4: { name: 'L4, key-point coverage' },
  },
  stats: {
    majorError: { name: 'L4 major-error rate', unit: '%', better: 'lower', note: 'Share of L4 answers with at least one major error.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    const full = publishedGrid(html, paper, 'A2.T1', 'All models, all conditions, all levels', 52, 10);
    const totals = publishedGrid(html, paper, 'S2.T4', 'Effect of added knowledge on the ten models', 15, 11);
    requireTable(full[0][8] === 'Major-error' && full[0][9] === 'Overall' &&
      full[1].join('|') === 'Model|Condition|L1|L1o|L2|L3a|L3b|L4|rate (%)|score (%)', paper);
    requireTable(totals[0][1] === 'Overall score (%), higher is better' && totals[0][6] === 'Major-error rate (%), lower is better' &&
      totals[1].join('|') === ['Model', ...settings, ...settings].join('|'), paper);
    // Only the first row of each five-row block names the model. Ignore the three group means in Table 4.
    return models.flatMap((model, i) => settings.map((setting, j) => {
      const [name, condition, ...cells] = full[2 + i * settings.length + j];
      const check = totals[i + 2];
      requireTable(name === (j ? '' : model) && condition === setting && check[0] === model, paper);
      const [l1, l1Open, l2, l3a, l3b, l4, majorError, score] = cells.map(x => boundedNumber(x));
      requireTable(score === boundedNumber(check[1 + j]) && majorError === boundedNumber(check[6 + j]), paper);
      return { model, setting, score, trials: 1, metrics: { l1, l1Open, l2, l3a, l3b, l4, majorError } };
    }));
  },
} satisfies Leaderboard;
