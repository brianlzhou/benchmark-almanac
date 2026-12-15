// Qwen3-ASR-1.7B model card, Singing, MIR-1k-vocal row, six recognition systems.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B/raw/main/README.md';

export default {
  benchmark: 'mir-1k',
  url: 'https://huggingface.co/Qwen/Qwen3-ASR-1.7B',
  feed,
  host: 'Qwen',
  terms: 'Qwen publishes the Qwen3-ASR model card on Hugging Face under Apache 2.0.',
  headline: 'Qwen reports word error rate as a percentage on the vocal tracks of MIR-1K.',
  async fetch() {
    const t = await sourceTable(feed, '189b0adb3f7a0f186532');
    const rows = t[0].slice(1).map((name, i) => ({
      model: name.replace(/\s+-/g, '-'), score: numberIn(t[3][i + 1]),
    }));
    const link = 'https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct';
    const omni = await sourceTable(link + '/raw/main/README.md', '6e05a765e29e58108060');
    const additional = omni[0].slice(1).flatMap((model, i) => {
      const score = numberIn(omni[11][i + 1]);
      const prior = rows.find(r => r.model === model);
      if (prior && prior.score !== score) throw new Error('MIR-1K cards disagree on ' + model);
      return prior ? [] : [{ model, score, link }];
    });
    return checked([...rows, ...additional], 12);
  },
} satisfies Leaderboard;
