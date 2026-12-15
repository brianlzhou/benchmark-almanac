// Irish-BLiMP. The authors' heatmap and the printed values above the bars
// agree on all ten totals. The category values reproduce the averages using
// the public split sizes (1,014 test pairs, excluding five examples).
// Recheck both figures and Table 2 if the proceedings PDF changes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const feed = 'https://aclanthology.org/2026.lrec-1.359.pdf';
const digest = 'f4385458f9f7176b4e3e73b3b9759d3aef50fcda310a8f28007248dad4c22d2c';
const parts = {
  verbalMorphology: { name: 'Verbal morphology', group: 'Grammar' },
  nouns: { name: 'Nouns and cases', group: 'Grammar' },
  adjectives: { name: 'Adjectives and comparison', group: 'Grammar' },
  pronouns: { name: 'Pronouns', group: 'Grammar' },
  articles: { name: 'Articles and determiners', group: 'Grammar' },
  numbers: { name: 'Numbers', group: 'Grammar' },
  copula: { name: 'Copula and bí', group: 'Grammar' },
  clauses: { name: 'Clause structure and word order', group: 'Grammar' },
  questions: { name: 'Questions and negation', group: 'Grammar' },
  discourse: { name: 'Discourse and sentence types', group: 'Grammar' },
  adverbs: { name: 'Adverbs and modifiers', group: 'Grammar' },
};
const stats = {
  fewShot: { name: 'Five-shot accuracy', unit: '%' },
  context: { name: 'Accuracy with grammar book context', unit: '%' },
  deviation: { name: 'Standard deviation across grammar categories', unit: '%' },
};
const data: [string, number[]][] = [
  ['gpt-5', [73.5, 68.3, 67.5, 67.5, 66.7, 80.0, 66.7, 83.3, 84.1, 66.0, 78.0, 87.3, 81.1, 80.0, 8.41]],
  ['claude-sonnet-4.5', [65.9, 58.7, 55.0, 57.5, 70.0, 70.0, 40.0, 75.0, 78.2, 70.0, 68.3, 83.1, 17.3, 1.4, 12.24]],
  [
    'gemini-2.5-flash-lite (snapshot unspecified)',
    [67.1, 60.0, 68.3, 60.0, 74.4, 83.3, 63.3, 75.0, 72.4, 54.0, 68.3, 74.6, 76.1, 67.4, 8.55],
  ],
  [
    'Llama-4-Scout-17B-16E-Instruct',
    [47.2, 49.0, 44.2, 45.0, 45.6, 50.0, 63.3, 41.7, 44.7, 46.0, 53.7, 47.9, 68.7, 61.7, 5.97],
  ],
  ['gpt-oss-120b', [53.2, 51.3, 53.3, 62.5, 53.3, 50.0, 36.7, 56.7, 54.1, 58.0, 51.2, 56.3, 52.0, 51.4, 6.51]],
  ['gpt-oss-20b', [51.0, 50.6, 50.0, 52.5, 50.0, 56.7, 36.7, 53.3, 51.2, 54.0, 46.3, 56.3, 50.7, 50.4, 5.53]],
  [
    'Mistral-Small-3.2-24B-Instruct',
    [49.5, 50.0, 43.3, 57.5, 50.0, 53.3, 56.7, 41.7, 50.6, 46.0, 46.3, 56.3, 65.2, 67.7, 5.43],
  ],
  ['gemma-3-27b-it', [56.3, 53.8, 55.8, 42.5, 55.6, 60.0, 40.0, 63.3, 65.3, 52.0, 63.4, 53.5, 65.2, 66.6, 8.16]],
  ['Llama-2-13b', [49.0, 47.1, 41.7, 57.5, 55.6, 53.3, 63.3, 38.3, 47.6, 58.0, 46.3, 56.3, 51.2, 49.0, 7.69]],
  ['UCCIX', [48.8, 48.4, 42.5, 57.5, 54.4, 50.0, 63.3, 40.0, 43.5, 58.0, 46.3, 57.7, 50.4, 49.1, 7.61]],
];
export function irishRows(): LeaderboardRow[] {
  const keys = [...Object.keys(parts), ...Object.keys(stats)];
  return data.map(([model, [score, ...v]]) => {
    if (v.length !== keys.length) throw Error('Incomplete irish-blimp row');
    return { model, score, metrics: Object.fromEntries(v.map((n, i) => [keys[i], n])) };
  });
}
const board: Leaderboard = {
  benchmark: 'irish-blimp',
  url: 'https://aclanthology.org/2026.lrec-1.359/',
  feed,
  static: 'paper',
  terms: 'McGiff et al. publish these results in Figures 2 and 4 and Table 2 of their LREC 2026 paper.',
  headline:
    'The headline uses zero-shot accuracy. The authors also test five examples and grammar book context. An explanation without the requested letter can count as wrong.',
  parts,
  stats,
  async fetch() {
    return chartRows(feed, digest, irishRows());
  },
};
export default board;
