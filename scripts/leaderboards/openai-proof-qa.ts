import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'openai-proof-qa',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=39',
  feed: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf',
  terms: 'OpenAI published this 20-problem comparison in the GPT-5 family system cards.',
  headline: 'Pass@1 on the internal bottleneck questions. The reader preserves the refusal-inclusive comparison and uses the more precise later labels for rounded results.',
  aliases: { 'gpt-5-thinking-mini': 'gpt-5-mini' },
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '31133a3f53b520713b87ff9b92ddf90d3e699ac8b47f87c3e739b4365e8bfecf',
        [
          // PDF page 39, Figure 22, all three bars.
          { model: 'GPT-5.4 Thinking', score: 4.16, setting: 'Thinking',
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=39' },
          { model: 'GPT-5.3 Codex', score: 5.8,
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=39' },
          { model: 'GPT-5.5', score: 1.7,
            link: 'https://deploymentsafety.openai.com/gpt-5-5/gpt-5-5.pdf#page=39' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/gpt-5-system-card.pdf',
        'f9f9c72d08cba81dcbb189129119357c8c32eca4e0b16c813aca386aed6b0459',
        [
          // PDF page 41, OpenAI-Proof Q&A, exclude ChatGPT agent.
          { model: 'OpenAI o3', score: 2, setting: 'No browsing',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=41' },
          { model: 'gpt-5-thinking', score: 2, setting: 'Thinking · No browsing · launch candidate',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=41' },
          { model: 'gpt-5-thinking-mini', score: 1, setting: 'Thinking · No browsing · launch candidate',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=41' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/2a7d98b1-57e5-4147-8d0e-683894d782ae/5p1_codex_max_card_03.pdf',
        '43c3faa179f6b5877363dd9d0630cb8c185e825c5c17628a331127ab3a162c23',
        [
          // PDF page 25, Figure 14, separate last two labels.
          { model: 'gpt-5.1-thinking', score: 0, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/2a7d98b1-57e5-4147-8d0e-683894d782ae/5p1_codex_max_card_03.pdf#page=25' },
          { model: 'gpt-5.1-codex-max', score: 8, setting: 'Default',
            link: 'https://cdn.openai.com/pdf/2a7d98b1-57e5-4147-8d0e-683894d782ae/5p1_codex_max_card_03.pdf#page=25' },
          { model: 'gpt-5.1-codex-max', score: 8, setting: 'With refusals',
            link: 'https://cdn.openai.com/pdf/2a7d98b1-57e5-4147-8d0e-683894d782ae/5p1_codex_max_card_03.pdf#page=25' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf',
        '5fe918b740727770d0571684fd8c168190172649d2b2e8b7ca4cacad23b3e027',
        [
          // PDF page 22, OpenAI-Proof Q&A, fourth bar.
          { model: 'gpt-5.2-thinking', score: 3, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=22' },
        ],
      ),
      chartRows(
        'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf',
        'e1d430988982bb6617c19db37bec03cbefba1771657d5ab57743dbfc53e7aa50',
        [
          // PDF page 28, Figure 17, second bar.
          { model: 'gpt-5.2-codex', score: 8.33,
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=28' },
          // PDF page 36, Table 20, OPQA v0.
          { model: 'gpt-5.4-mini', score: 7.5, setting: 'OPQA v0',
            link: 'https://deploymentsafety.openai.com/gpt-5-4-thinking/gpt-5-4-thinking.pdf#page=36' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
