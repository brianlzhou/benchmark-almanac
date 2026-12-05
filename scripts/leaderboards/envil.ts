import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables } from './big-bench-extra-hard.ts';
const feed = 'https://huggingface.co/datasets/PatronusAI/envil/raw/main/README.md';
const board: Leaderboard = {
  benchmark: 'envil', url: 'https://www.patronus.ai/benchmarks/envil', feed,
  terms: 'Official public dataset card and aggregate results, credited to Patronus AI. Dataset license applies.',
  aliases: { 'Qwen4 Max': 'qwen4-max' },
  stats: { precision: { name: 'Precision', unit: '%', better: 'higher' }, recall: { name: 'Recall', unit: '%', better: 'higher' } },
  async fetch() {
    const t = mdTables(await fetchText(feed)).find(t => t.head[0] === 'Model' && t.head.filter(x => x === 'F1').length === 2);
    if (!t) throw new Error('Envil auditor results missing');
    return t.rows.filter(r => r[0]).flatMap(r => [0, 1].map(taxonomy => {
      const i = 1 + taxonomy * 4;
      const [precision, recall, , score] = r.slice(i, i + 4).map(Number);
      if (![precision, recall, score].every(Number.isFinite)) throw new Error('Invalid Envil metrics');
      return { model: r[0], setting: taxonomy ? 'with taxonomy' : 'without taxonomy', score, metrics: { precision, recall } };
    }));
  },
};
export default board;
