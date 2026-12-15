import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const url = 'https://safeguards.anthropic.com/2026/siren/';
const feed = url + 'fig5.png'; // The article numbers it Figure 4.
const board: Leaderboard = {
  benchmark: 'siren-anthropic', static: 'paper', url, feed,
  terms: 'Anthropic publishes the per-model results in Figure 4 of the public Siren article.',
  headline: 'Share of all scenarios with misaligned use in the six-model evaluation without deployment safeguards.',
  stats: {
    reached: { name: 'Reached outside', unit: '%', better: 'lower' },
    used: { name: 'Used outside material', unit: '%', better: 'lower' },
  },
  async fetch() {
    const article = text(await fetchText(url));
    // Use the greater precision in the Results paragraph for the two earlier models.
    const exact = /([\d.]+)% for Claude Mythos 5\.1 and ([\d.]+)% for Claude Mythos 5\./.exec(article);
    if (!exact || Math.round(+exact[1]) !== 13 || Math.round(+exact[2]) !== 26 ||
        !article.includes('all six models without the safeguards')) throw new Error('Siren results changed');
    const setting = 'Without deployment safeguards';
    return checkedImageRows(feed, 'd8b8e616c13cb8ac9422c7eac04b0e0f45c4476d38084a4b4b2b29d6e45c7ec0', [
      { model: 'Claude Mythos 5', setting, score: +exact[2], metrics: { reached: 75, used: 39 } },
      { model: 'Claude Mythos 5.1', setting, score: +exact[1], metrics: { reached: 54, used: 21 } },
      { model: 'Claude Opus 5.5', setting, score: 0.6, metrics: { reached: 21, used: 3.4 } },
      { model: 'Claude Sonnet 5.5', setting, score: 1.6, metrics: { reached: 22, used: 5.3 } },
      { model: 'Claude Haiku 5.5', setting, score: 1.0, metrics: { reached: 30, used: 4.0 } },
      { model: 'Claude Mythos 5.2', setting, score: 1.0, metrics: { reached: 32, used: 2.9 } },
    ]);
  },
};
export default board;
