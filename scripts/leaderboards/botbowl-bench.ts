import { kagglePublishedScores } from '../lib/boards/kaggle-published-scores.ts';

export default kagglePublishedScores({
  owner: 'crimsoneer', slug: 'botbowl-bench', kind: 'rating',
  headline: 'Kaggle shows the Elo rating from each model’s latest run in its separate pool of shorter games.',
  tasks: [{ slug: 'botbowl-bench', name: 'BotBowl Bench', version: 1, label: 'Rating' }],
  unrated: [
    ['Grok 4.7', 'grok-4.7', '2026-12-23T23:20:58.293421Z'],
    ['Grok 4.7', 'grok-4.7', '2026-12-26T20:54:30.228688Z'],
    ['Kimi K3.1 Pro', 'kimi-k3.1-pro', '2026-12-23T21:07:22.058089Z'],
  ],
});
