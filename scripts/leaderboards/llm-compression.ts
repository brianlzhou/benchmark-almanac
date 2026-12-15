// Use the published BPC average, including the authors' rounding.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/hkust-nlp/llm-compression-intelligence/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'llm-compression',
  url: 'https://github.com/hkust-nlp/llm-compression-intelligence#compression-leaderboard',
  feed,
  terms: 'The authors list MIT for their work and separate dataset terms in the README.',
  headline: 'The authors report average bits per character across three corpora. Lower values mean better compression.',
  // The source numbers all three Llama generations, including the original LLaMA.
  // The catalog has no 30B checkpoint. Do not substitute the 33B model.
  aliases: { 'Llama-1-65b': 'llama-65b', 'Llama-1-13b': 'llama-13b', 'Llama-1-7b': 'llama-7b' },
  parts: {
    commonCrawl: { name: 'Common Crawl', group: 'Corpus', better: 'lower' },
    python: { name: 'Python', group: 'Corpus', better: 'lower' },
    arxivMath: { name: 'Arxiv-Math', group: 'Corpus', better: 'lower' },
  },
  async fetch() {
    const source = await fetchText(feed);
    if (!source.includes('average bits per character')) throw new Error('Compression metric changed');
    const data = scoredTable(markdownTables(source), 'Model|Common Crawl|Python|Arxiv-Math|Average');
    return checkedRows(data.map(([name, crawl, python, math, average]) => ({
      // The resolver assigns bare Mistral-7b to v0.1, but the leaderboard gives no version.
      model: /^Mistral-7b$/i.test(name) ? name + ' (snapshot unspecified)' : name,
      score: value(average),
      metrics: { commonCrawl: value(crawl), python: value(python), arxivMath: value(math) },
    })), 28, 'LLM Compression');
  },
};
export default board;
