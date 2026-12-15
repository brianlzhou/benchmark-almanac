// Qwen3-ASR-1.7B model card, Singing, M4Singer row, six recognition systems.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B/raw/main/README.md';

export default {
  benchmark: 'm4singer',
  url: 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B',
  feed,
  host: 'Qwen',
  terms: 'Qwen publishes the Qwen3-ASR model card on Hugging Face under Apache 2.0.',
  headline: 'Qwen reports word error rate as a percentage on M4Singer.',
  async fetch() {
    const t = await sourceTable(feed, '189b0adb3f7a0f186532');
    const rows = t[0].slice(1).map((name, i) => ({
      model: name.replace(/\s+-/g, '-'), score: numberIn(t[2][i + 1]),
    }));
    return checked(rows, 6);
  },
} satisfies Leaderboard;
