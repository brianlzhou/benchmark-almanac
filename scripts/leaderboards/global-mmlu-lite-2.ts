// Global MMLU Lite 2.0 on Kaggle Benchmarks (Cohere Labs). The board's "Average" task is the mean accuracy
// across its evaluated languages (a fraction shown as a percentage), alongside per-language and cultural
// split tasks with 95% confidence intervals. Read through the shared Kaggle helper in kaggle-game-arena.ts.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRowsWithBounds } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'global-mmlu-lite-2',
  url: 'https://www.kaggle.com/benchmarks/cohere-labs/global-mmlu-lite',
  feed: `${kaggleFeed('cohere-labs', 'global-mmlu-lite')} (Average)`,
  terms: KAGGLE_TERMS,
  parts: {
    culturallyAgnostic: { name: 'Culturally agnostic', group: 'Cultural split' },
    culturallySensitive: { name: 'Culturally sensitive', group: 'Cultural split' },
    arabic: { name: 'Arabic', group: 'Language' },
    bengali: { name: 'Bengali', group: 'Language' },
    burmese: { name: 'Burmese', group: 'Language' },
    chinese: { name: 'Chinese', group: 'Language' },
    english: { name: 'English', group: 'Language' },
    french: { name: 'French', group: 'Language' },
    german: { name: 'German', group: 'Language' },
    hindi: { name: 'Hindi', group: 'Language' },
    indonesian: { name: 'Indonesian', group: 'Language' },
    italian: { name: 'Italian', group: 'Language' },
    japanese: { name: 'Japanese', group: 'Language' },
    korean: { name: 'Korean', group: 'Language' },
    portuguese: { name: 'Portuguese', group: 'Language' },
    spanish: { name: 'Spanish', group: 'Language' },
    swahili: { name: 'Swahili', group: 'Language' },
    yoruba: { name: 'Yoruba', group: 'Language' },
  },
  aliases: {
    'Command A': 'cohere-command-a',
  },
  fetch: () =>
    kaggleRowsWithBounds('cohere-labs', 'global-mmlu-lite', 'Average', 100, {
      culturallyAgnostic: { task: 'Culturally Agnostic', scale: 100, interval: true },
      culturallySensitive: { task: 'Culturally Sensitive', scale: 100, interval: true },
      arabic: { task: 'Arabic', scale: 100, interval: true },
      bengali: { task: 'Bengali', scale: 100, interval: true },
      burmese: { task: 'Burmese', scale: 100, interval: true },
      chinese: { task: 'Chinese', scale: 100, interval: true },
      english: { task: 'English', scale: 100, interval: true },
      french: { task: 'French', scale: 100, interval: true },
      german: { task: 'German', scale: 100, interval: true },
      hindi: { task: 'Hindi', scale: 100, interval: true },
      indonesian: { task: 'Indonesian', scale: 100, interval: true },
      italian: { task: 'Italian', scale: 100, interval: true },
      japanese: { task: 'Japanese', scale: 100, interval: true },
      korean: { task: 'Korean', scale: 100, interval: true },
      portuguese: { task: 'Portuguese', scale: 100, interval: true },
      spanish: { task: 'Spanish', scale: 100, interval: true },
      swahili: { task: 'Swahili', scale: 100, interval: true },
      yoruba: { task: 'Yoruba', scale: 100, interval: true },
    }),
};
export default board;
