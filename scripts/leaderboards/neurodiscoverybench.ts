// Allen Institute tested DataVoyager with the datasets. The no-data probes remove the input.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://allenai.org/blog/neurodiscoverybench';
const board: Leaderboard = {
  benchmark: 'neurodiscoverybench', feed, url: feed, static: 'paper',
  terms: 'Ai2 reports this result in its public NeuroDiscoveryBench article.',
  headline: 'DataVoyager’s score on NeuroDiscoveryBench with the supplied datasets, in percent.',
  harnesses: 'system',
  async fetch() {
    const page = text(await fetchText(feed));
    const match = page.match(/DataVoyager \(using (GPT-[\d.]+), (\w+) reasoning, no web search\) scored substantially higher, (\d+(?:\.\d+)?)%/);
    if (!match || !page.includes('NeuroDiscoveryBench') || !page.includes('Results & insights')) {
      throw new Error('Missing NeuroDiscoveryBench results');
    }
    return [{ model: match[1], harness: 'DataVoyager', setting: match[2] + ' reasoning, no web search', score: Number(match[3]) }];
  },
};
export default board;
