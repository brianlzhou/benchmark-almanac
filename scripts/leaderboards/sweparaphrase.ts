import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const url = 'https://huggingface.co/KBLab/sentence-bert-swedish-cased';
const feed = url + '/raw/main/README.md';
const board: Leaderboard = {
  benchmark: 'sweparaphrase', static: 'paper', url: url + '#evaluation-results', feed,
  terms: 'KBLab publishes the three model revisions and both correlations on its public Hugging Face model card.',
  headline: 'Pearson correlation on the 165 corrected sentence pairs in SweParaphrase v1.0.',
  stats: { spearman: { name: 'Spearman correlation', unit: 'score', better: 'higher' } },
  async fetch() {
    const source = await fetchText(feed);
    const marker = 'Results from **SweParaphrase v1.0** are displayed below.';
    const start = source.indexOf(marker);
    const end = source.indexOf('The following code snippet', start);
    const [t, extra] = markdownTables(source.slice(start, end));
    if (!source.includes('# KBLab/sentence-bert-swedish-cased') || start < 0 || end < 0 || extra ||
        t?.[0].join('|') !== 'Model version|Pearson|Spearman' ||
        t.slice(1).map(row => row[0]).join('|') !== 'v1.0|v1.1|v2.0') throw new Error('SweParaphrase v1 table changed');
    return t.slice(1).map(([revision, pearson, spearman]) => {
      if (![pearson, spearman].every(s => /^-?\d+\.\d+$/.test(s) && Math.abs(+s) <= 1)) throw new Error('Invalid correlation');
      return { model: 'KBLab/sentence-bert-swedish-cased ' + revision, score: +pearson, metrics: { spearman: +spearman } };
    });
  },
};
export default board;
