// OpenAI reports the number of trials but supplies neither a task list nor a dated snapshot here.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://cdn.openai.com/gpt-4o-system-card.pdf';
export default {
  benchmark: 'metr-ml-engineering-tasks',
  url: feed + '#page=18',
  feed,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI reports one result for its own selection of METR machine learning engineering tasks in the GPT-4o System Card.',
  headline: 'Percentage of successful trials in the August 2024 OpenAI evaluation. The card gives no count of unique tasks.',
  stats: { successes: { name: 'Successful trials', unit: 'count', better: 'higher' } },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f').map(p => p.replace(/\s+/g, ' '));
    const pattern = /Select machine learning engineering tasks from METR: (\d+)\/(\d+) trials/g;
    const entries = [...(pages[17] ?? '').matchAll(pattern)];
    if (!pages[0]?.includes('GPT-4o System Card') || !pages[0]?.includes('August 8, 2024') ||
        !pages[16]?.includes('assessments of GPT-4o’s ability to automate machine learning research') ||
        entries.length !== 1 || entries[0][1] !== '0' || entries[0][2] !== '10')
      throw new Error('Review the OpenAI selection, model and trial count');
    const successes = Number(entries[0][1]);
    const trials = Number(entries[0][2]);
    return [{ model: 'GPT-4o (checkpoint unspecified)', setting: 'OpenAI selection, August 2024',
      score: 100 * successes / trials, trials, metrics: { successes } }];
  },
} satisfies Leaderboard;
