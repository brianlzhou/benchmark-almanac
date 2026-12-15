import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'monorepo-bench-openai',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=27',
  feed: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf',
  terms: 'OpenAI published pass@1 charts in the GPT-5.3 Codex, GPT-5.4 Thinking and GPT-5.5 cards.',
  headline: 'Pass@1 requires all task-specific hidden tests to pass. The 50-task diagnostic in the Astra card is outside this series.',
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        'e1d430988982bb6617c19db37bec03cbefba1771657d5ab57743dbfc53e7aa50',
        [
          // PDF page 27, Figure 15, four original labels.
          { model: 'gpt-5.2-thinking', score: 56.7, setting: 'Thinking · March report',
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=27' },
          { model: 'gpt-5.2-codex', score: 54.67, setting: 'March report',
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=27' },
          { model: 'gpt-5.3-codex', score: 56,
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=27' },
          { model: 'gpt-5.4-thinking', score: 59.33, setting: 'Thinking',
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=27' },
          // PDF page 36, Table 20, Monorepo-Bench row only.
          { model: 'gpt-5.4-mini', score: 54,
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=36' },
        ],
      ),
      chartRows(
        'https://deploymentsafety.openai.com/gpt-5-3-codex/gpt-5-3-codex.pdf',
        '320635949a1e8b127af026167c4e991bb73a7e1f2ab824ee07fd764a92708107',
        [
          // PDF page 20, Figure 8, first bar.
          { model: 'gpt-5.1-codex-max', score: 53,
            link: 'https://deploymentsafety.openai.com/gpt-5-3-codex/gpt-5-3-codex.pdf#page=20' },
        ],
      ),
      chartRows(
        'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf',
        '31133a3f53b520713b87ff9b92ddf90d3e699ac8b47f87c3e739b4365e8bfecf',
        [
          // PDF page 37, Figure 18, GPT-5.5 bar.
          { model: 'GPT-5.5', score: 60,
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=37' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
