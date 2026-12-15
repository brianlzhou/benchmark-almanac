import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const board: Leaderboard = {
  benchmark: 'cobench-anthropic',
  host: 'Anthropic',
  static: 'paper',
  url: 'https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf#page=37',
  feed: 'https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf',
  terms: 'Anthropic published Figure 2.3.4.1.A in the Claude Opus 5.5 system card.',
  headline: 'Percentage of 500 problems solved in one API attempt on CoBench 2.1. Anthropic ran Opus 5.5 after three environment changes. It measured the effect of one change. Earlier versions are incompatible.',
  async fetch() {
    // The publisher embeds some scores as images. Reject any change before reusing the labels.
    const groups = await Promise.all([
      chartRows(
        board.feed,
        '7311c9c6bbb16d012f1c12c7418b05949fcf7ae3e30d2c40f22050074b2a7378',
        [
          // PDF page 37, Figure 2.3.4.1.A, CoBench 2.1.
          { model: 'Claude Opus 5', score: 53.2, setting: '2.1 · API · one attempt', trials: 1,
            link: 'https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf#page=37' },
          { model: 'Claude Mythos 5.1', score: 53.4, setting: '2.1 · API · one attempt', trials: 1,
            link: 'https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf#page=37' },
          { model: 'Claude Opus 5.5', score: 55.8, setting: '2.1 · API · one attempt · 13 days later', trials: 1,
            link: 'https://assets.claude.com/fc1b44717c85dc068bc6ba5024219938094694bd.pdf#page=37' },
        ],
      ),
    ]);
    return groups.flat();
  },
};
export default board;
