import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://web.archive.org/web/20260720041822id_/https://www.snowflake.com/en/blog/engineering/cortex-analyst-multi-turn-conversations-support/';
const board: Leaderboard = {
  benchmark: 'cortex-analyst-multi-turn-snowflake', static: 'paper', url: feed.replace('id_/', '/'), feed,
  terms: 'Snowflake published this evaluation in a public engineering article archived July 20, 2026.',
  headline: 'Percentage of rewritten questions that Mistral Large 2 rated good in the multi-turn evaluation.',
  harnesses: 'system',
  async fetch() {
    const article = text(await fetchText(feed));
    const match = /Llama 3\.1 70B, on the other hand, did not have this issue, and (\d+(?:\.\d+)?)% of the rewritten questions were rated as good by the LLM judge/.exec(article);
    if (!match || +match[1] > 100 || !article.includes('asked Mistral Large 2 to decide') ||
        !article.includes('we used Llama 3.1 70B as the summarization agent in Cortex Analyst')) throw new Error('Cortex Analyst evaluation changed');
    // Snowflake leaves the checkpoint unspecified. The approximate 8B error rate counts only one failure mode.
    return [{ model: 'Llama 3.1 70B (checkpoint unspecified)', harness: 'Cortex Analyst summarization agent', score: +match[1] }];
  },
};
export default board;
