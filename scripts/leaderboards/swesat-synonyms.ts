// The National Library reports accuracy on SweSAT Synonyms 1.0, before SuperLim's 739-item split.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://kb-labb.github.io/posts/2021-08-23-a-swedish-sentence-transformer/';
const board: Leaderboard = {
  benchmark: 'swesat-synonyms', feed, url: feed, host: 'KBLab', static: 'paper',
  terms: 'KBLab publishes its SweSAT accuracy and links its reproducibility script in the public report.',
  headline: 'Accuracy on the original five-option SweSAT Synonyms task.',
  async fetch() {
    const page = text(await fetchText(feed));
    const m = page.match(/SweSAT synonyms KB-SBERT hasn.{1,2}t .*?KB-SBERT accuracy: \\\((\d+\.\d+)\\%\\\)\s*\. Replicate results: evaluate_swesat\.py/);
    if (!m) throw new Error('Missing KB-SBERT SweSAT result');
    return [{ model: 'KB-SBERT', score: Number(m[1]) }];
  },
};
export default board;
