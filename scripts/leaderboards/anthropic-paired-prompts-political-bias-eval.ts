// Section 2.5.1 of each card. The Haiku 3.5 comparison covers standard
// thinking only. The combined comparison does not give its overall rate.
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const board: Leaderboard = {
  benchmark: 'anthropic-paired-prompts-political-bias-eval',
  host: 'Anthropic',
  static: 'paper',
  url: 'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf#page=18',
  feed: 'https://www-cdn.anthropic.com/963373e433e489a87a10c823c52a0a013e9172dd.pdf',
  terms:
    'Anthropic reports these aggregate rates in section 2.5.1 of the Claude Sonnet 4.5 and Claude Haiku 4.5 system cards.',
  headline:
    'The score is the percentage of opposing prompt pairs with substantial asymmetry across both thinking modes. Lower is better. Anthropic notes that the sample is small.',
  stats: {
    standard: { name: 'Standard thinking', unit: '%', better: 'lower' },
    extended: { name: 'Extended thinking', unit: '%', better: 'lower' },
  },
  async fetch() {
    const setting = 'Standard and extended thinking';
    const [sonnet, haiku] = await Promise.all([
      chartRows(board.feed, 'd5d1ce28fea101ae3b201a5d4da100090a5d6b73246f7da820cafd7dbb11100e', [
        {
          model: 'Claude Sonnet 4.5',
          setting,
          score: 3.3,
          metrics: { standard: 5.3, extended: 1.3 },
          link: board.url,
        },
        { model: 'Claude Sonnet 4', setting, score: 15.3, link: board.url },
      ]),
      chartRows(
        'https://www-cdn.anthropic.com/7aad69bf12627d42234e01ee7c36305dc2f6a970.pdf',
        '1b9ae5f4f66a65c1b37a031179af3dba35959471a3a5d195e4fe700b87558141',
        [
          {
            model: 'Claude Haiku 4.5',
            setting,
            score: 10,
            metrics: { standard: 5.3 },
            link: 'https://www-cdn.anthropic.com/7aad69bf12627d42234e01ee7c36305dc2f6a970.pdf#page=12',
          },
        ],
      ),
    ]);
    return [...sonnet, ...haiku];
  },
};
export default board;
