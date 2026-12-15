// Moonshot's original Kimi Code Bench figure in "1. Coding with Vision", Kimi K2.5.
// Report the printed ± values as given. The article does not specify their statistical meaning.
// Later Kimi Code Bench v2 results use a different task set.
import type { Leaderboard } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const figure = 'https://kimi-img.kimi.ai/pub/slides/kimi-fs/weaver/assets/ad0be0b465097e99dd02361fc69040f5.webp';

const figure26 = 'https://kimi-file.kimi.ai/prod-chat-kimi/kfs/4/2/2026-04-20/1d7j305qav1fc641b5670?x-tos-process=image%2Fauto-orient%2C1%2Fstrip%2Fignore-error%2C1';

const board: Leaderboard = {
  benchmark: 'kimi-code-bench',
  url: 'https://www.kimi.com/blog/kimi-k2-5',
  feed: figure,
  terms: 'Moonshot AI publishes this comparison in the Kimi K2.5 launch article.',
  stats: {
    uncertainty: { name: 'Reported ±', unit: '%', note: 'The figure reports an uncertainty in percentage points without specifying its type.' },
  },
  aliases: { 'Kimi K2 0905': 'kimi-k2-sep-2025' },
  async fetch() {
    const original = await checkedImageRows(figure, '3f64fa1b9ad11847278a5224b1dc872137afb3a0800414497c8430faea72add6', [
      { model: 'Kimi K2.5', score: 57.4, metrics: { uncertainty: 1.9 } },
      { model: 'Kimi K2 Thinking', score: 43.7, metrics: { uncertainty: 3.6 } },
      { model: 'Kimi K2 0905', score: 39.6, metrics: { uncertainty: 3.1 } },
    ]);
    // The K2.6 chart repeats K2.5 at 57.4 and adds K2.6. Keep the first reading of K2.5.
    const next = await checkedImageRows(figure26, '43639c832b495540ca689c620e9811bb14a5f91c4196bbeec9f036406af06657', [
      { model: 'Kimi K2.6', score: 68.2, link: 'https://www.kimi.com/blog/kimi-k2-6' },
    ]);
    return [...original, ...next];
  },
};

export default board;
