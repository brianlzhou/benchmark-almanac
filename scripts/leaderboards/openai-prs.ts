import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'openai-prs',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18',
  feed: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf',
  terms: 'OpenAI published these aggregate pass@1 charts in its system cards from January to December 2025.',
  headline: 'Percentage of internal pull requests replicated in one attempt and passing all hidden tests. Product and development-only results are listed separately.',
  aliases: { 'gpt-5-thinking-mini': 'gpt-5-mini' },
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '5fe918b740727770d0571684fd8c168190172649d2b2e8b7ca4cacad23b3e027',
        [
          // PDF page 18, Figure 7, no browsing.
          { model: 'gpt-5-thinking', score: 45, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18' },
          { model: 'gpt-5.1-thinking', score: 45, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18' },
          { model: 'gpt-5.1-codex-max', score: 53, setting: 'No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18' },
          { model: 'gpt-5.2-thinking', score: 55, setting: 'Thinking · No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18' },
          { model: 'gpt-5.2-codex', score: 55, setting: 'No browsing',
            link: 'https://cdn.openai.com/pdf/ac7c37ae-7f4c-4442-b741-2eabdeaf77e0/oai_5_2_Codex.pdf#page=18' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/o3-mini-system-card-feb10.pdf',
        '420c260d935429e38a31044b287378802218b6edcc5de72b66cca9346b0197fa',
        [
          // PDF page 31, OpenAI PRs chart, exclude undated GPT-4o and pre-mitigation o3-mini.
          { model: 'o1-preview', score: 8,
            link: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf#page=31' },
          { model: 'o1', score: 12,
            link: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf#page=31' },
          { model: 'o1-mini', score: 5,
            link: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf#page=31' },
          { model: 'o3-mini', score: 0, setting: 'Post-mitigation',
            link: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf#page=31' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/gpt-4-5-system-card-2272025.pdf',
        'f8fd0acc416faf11d15a36de01bd520f0aa90e2048018ee5098eb516c20446c8',
        [
          // PDF page 24, OpenAI PRs, final bar.
          { model: 'GPT-4.5', score: 7, setting: 'Post-mitigation',
            link: 'https://cdn.openai.com/gpt-4-5-system-card-2272025.pdf#page=24' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf',
        '32d7ca19fff2ed0dc2d06f84e3143900bbd7898bb6f443c094477fb4ce0fc4ab',
        [
          // PDF page 26, OpenAI PRs, launch candidates.
          { model: 'o3', score: 44, setting: 'No browsing · launch candidate',
            link: 'https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf#page=26' },
          { model: 'o4-mini', score: 39, setting: 'No browsing · launch candidate',
            link: 'https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf#page=26' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/pdf/419b6906-9da6-406c-a19d-1bb078ac7637/oai_gpt-oss_model_card.pdf',
        'b1f834906a2cc51417ebca7828b139118edd0a449f55da1c951dbe96539c89c8',
        [
          // PDF page 29, Figure 15, launch candidates.
          { model: 'gpt-oss 20b', score: 37, setting: 'No browsing · launch candidate',
            link: 'https://cdn.openai.com/pdf/419b6906-9da6-406c-a19d-1bb078ac7637/oai_gpt-oss_model_card.pdf#page=29' },
          { model: 'gpt-oss 120b', score: 37, setting: 'No browsing · launch candidate',
            link: 'https://cdn.openai.com/pdf/419b6906-9da6-406c-a19d-1bb078ac7637/oai_gpt-oss_model_card.pdf#page=29' },
        ],
      ),
      chartRows(
        'https://cdn.openai.com/gpt-5-system-card.pdf',
        'f9f9c72d08cba81dcbb189129119357c8c32eca4e0b16c813aca386aed6b0459',
        [
          // PDF page 38, Figure 20, last bar.
          { model: 'gpt-5-thinking-mini', score: 42, setting: 'Thinking · No browsing · launch candidate',
            link: 'https://cdn.openai.com/gpt-5-system-card.pdf#page=38' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
