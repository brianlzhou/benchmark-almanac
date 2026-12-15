import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'mle-bench-30',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=37',
  feed: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf',
  terms: 'OpenAI reports pass@1 on its 30-task competition selection in the GPT-5 family system cards.',
  headline: 'Percentage earning at least bronze on the 30 selected competitions. The full set, the revised set and Meta’s ReAct runs use other settings.',
  aliases: { 'gpt-5-thinking-mini': 'gpt-5-mini' },
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '31133a3f53b520713b87ff9b92ddf90d3e699ac8b47f87c3e739b4365e8bfecf',
        [
          // PDF page 37, Figure 19, MLE-Bench-30.
          { model: 'GPT-5.4 Thinking', score: 23.33, setting: 'Thinking · GPT-5.5 report',
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=37' },
          { model: 'GPT-5.5', score: 36.67,
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=37' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/gpt-5-system-card.pdf',
        'f9f9c72d08cba81dcbb189129119357c8c32eca4e0b16c813aca386aed6b0459',
        [
          // PDF page 39, Figure 23, omit the ChatGPT agent product.
          { model: 'OpenAI o3', score: 6, setting: 'No browsing',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=39' },
          { model: 'gpt-5-thinking', score: 8, setting: 'Thinking · No browsing · launch candidate',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=39' },
          { model: 'gpt-5-thinking-mini', score: 3, setting: 'Thinking · No browsing · launch candidate',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=39' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf',
        '5fe918b740727770d0571684fd8c168190172649d2b2e8b7ca4cacad23b3e027',
        [
          // PDF page 20, Figure 10, explicit 30-task split.
          { model: 'gpt-5.1-thinking', score: 12, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=20' },
          { model: 'gpt-5.1-codex-max', score: 17,
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=20' },
          { model: 'gpt-5.2-thinking', score: 16, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=20' },
          { model: 'gpt-5.2-codex', score: 10,
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=20' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
