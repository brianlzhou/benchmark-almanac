// The LaTeXML grid omits these results. Verify the entire reviewed HTML before replaying them.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
const board: Leaderboard = {
  ...{
    benchmark: 'huskyqa',
    url: 'https://arxiv.org/abs/2406.06469',
    feed: 'https://arxiv.org/html/2406.06469',
    terms: 'Results from Table 2(c), Table 5(b), Table 6 of arXiv:2406.06469. The paper lists CC BY 4.0.',
    static: 'paper',
    headline:
      'Tables 2(c), 5(b) and 6 give accuracy (%) on the 292-question HuskyQA test. Agent rows describe the complete system. Table 5(b) varies its math reasoner.',
    aliases: { 'gpt-4-turbo-0409': 'gpt-4-turbo-apr-2024' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '063cf53eb8cbc9c66f89a0aff9747f171053e03da1d7a7814d391d11490c8269'
    )
      throw Error('Paper changed. Review the published results again.');
    return [
      { model: 'ReAct Tulu2-7B', score: 7.19, setting: 'Mixed-tool agent' },
      { model: 'Lumos Llama2-7B', score: 9.59, setting: 'Mixed-tool agent' },
      { model: 'gpt-3.5-turbo-0125', score: 15.1, setting: 'Chain of thought' },
      { model: 'gpt-4-0125-preview', score: 20.2, setting: 'Chain of thought' },
      { model: 'gpt-4-turbo-0409', score: 25.3, setting: 'Chain of thought' },
      { model: 'GPT-4o (snapshot unspecified)', score: 26, setting: 'Chain of thought' },
      {
        model: 'Husky Llama2-7B',
        score: 20.9,
        setting: 'Mixed-tool agent',
        models: [
          'agent-husky/husky-v1-action-llama2-7b',
          'agent-husky/husky-v1-code-deepseekcoder-7b-instruct',
          'agent-husky/husky-v1-math-deepseekmath-7b-instruct',
          'agent-husky/husky-v1-query-llama2-7b',
        ],
      },
      {
        model: 'Husky Llama2-13B',
        score: 25,
        setting: 'Mixed-tool agent',
        models: [
          'agent-husky/husky-v1-action-llama2-13b',
          'agent-husky/husky-v1-code-deepseekcoder-7b-instruct',
          'agent-husky/husky-v1-math-deepseekmath-7b-instruct',
          'agent-husky/husky-v1-query-llama2-7b',
        ],
      },
      { model: 'Husky Llama3-8B', score: 20.89, setting: 'Mixed-tool agent' },
      { model: 'Husky Llama3-8B-all', score: 17.12, setting: 'All modules based on Llama-3-8B' },
      { model: 'Husky (math reasoner study)', score: 14.04, setting: 'Math reasoner based on Tulu-2-7B' },
      { model: 'Husky (math reasoner study)', score: 18.15, setting: 'Math reasoner based on Llama-3-8B' },
      { model: 'Husky (math reasoner study)', score: 20.89, setting: 'Math reasoner based on DeepSeekMath-7B-Instruct' },
    ];
  },
};
export default board;
