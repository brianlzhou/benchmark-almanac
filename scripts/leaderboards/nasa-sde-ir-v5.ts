// NASA-IMPACT/st-training-workflow README lines 31–42, NASA SDE IR headline result, released models. Columns MRR@1, MRR@5, NDCG@1 and NDCG@5. Exclude the subsequent Stage 2 training ablation.
import type { Leaderboard, BoardStat } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const results = 'https://raw.githubusercontent.com/NASA-IMPACT/st-training-workflow/HEAD/eval/results_json/nasa_sde_ir_20251024_v5_eval_dump.json';
const fields: [string, string, string][] = [];
const stats: Record<string, BoardStat> = {
  cap512: { name: 'NDCG@5 with 512 tokens', unit: 'score', better: 'higher' },
  cap1024: { name: 'NDCG@5 with 1,024 tokens', unit: 'score', better: 'higher' },
  binary: { name: 'NDCG@5 after binarization', unit: 'score', better: 'higher' },
};
const labels = { ndcg: 'NDCG', mrr: 'MRR', map: 'MAP', precision: 'Precision', recall: 'Recall', accuracy: 'Accuracy' };
for (const [group, prefix, suffix] of [
  ['mean', '', ''], ['weightedmean', 'weighted_', ' by query count'],
  ['qrels/qa_pairs.tsv', 'qa_', ' for questions'], ['qrels/search_pairs.tsv', 'search_', ' for search phrases'],
]) {
  for (const [name, label] of Object.entries(labels)) {
    for (const k of [1, 3, 5, 10]) {
      const key = prefix + name + k;
      if (key === 'ndcg5') continue;
      fields.push([key, name + '@' + k, group]);
      if (key === 'qa_ndcg5' || key === 'search_ndcg5') continue;
      stats[key] = { name: label + '@' + k + suffix, unit: 'score', better: 'higher' };
    }
  }
}

const feed = 'https://raw.githubusercontent.com/NASA-IMPACT/st-training-workflow/HEAD/README.md';

export default {
  benchmark: 'nasa-sde-ir-v5',
  url: 'https://github.com/NASA-IMPACT/st-training-workflow#nasa-sde-ir--headline-result-vs-released-models',
  feed,
  static: 'paper',
  terms: 'NASA and IBM publish the release comparison and the evaluation dump in the NASA-IMPACT training repository.',
  headline: 'The score is the published mean NDCG@5 across questions and search phrases on NASA SDE IR v5. Each query type has equal weight.',
  parts: { qa_ndcg5: 'Questions', search_ndcg5: 'Search phrases' },
  stats,
  async fetch() {
    const readme = await fetchText(feed);
    if (!readme.includes('nasa-impact/nasa-sde-IR-benchmark-20251024-v5')) throw new Error('Wrong NASA SDE edition');
    const table = reviewedTable(markdownTables(readme), '3102acb98ab1b9d08070');
    const dump: Record<string, Record<string, number>> = JSON.parse(await fetchText(results));
    const models: Record<string, string> = {
      'INDUS-ST': 'nasa-smd-ibm-st-v2',
      'ModernBERT-ST': 'modernbert-embed-base',
      'INDUS-SDE-ST': 'indus-sde-st-v0.2_polar-monkey-61_30k',
      'granite-embedding-small-english-r2': 'granite-embedding-small-english-r2',
    };
    function read(model: string, field: string, group = 'mean', similarity = 'cosine'): number {
      const key = 'nasa_sde_ir_20251024_v5____' + group + '__evaluator_' + similarity + '_' + field;
      const value = dump[model]?.[key];
      if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Missing NASA SDE score for ' + model + ' ' + key);
      return value;
    }
    const released = table.slice(1);
    return checked([...released, ['granite-embedding-small-english-r2']].map(([model, ...cells]) => {
      if (model === 'OpenAI text-embedding-3-small') {
        return { model, score: numberIn(cells[3]), metrics: {
          mrr1: numberIn(cells[0]), mrr5: numberIn(cells[1]), ndcg1: numberIn(cells[2]),
        } };
      }
      const id = models[model];
      const score = read(id, 'ndcg@5');
      const metrics: Record<string, number> = {};
      for (const [key, field, group] of fields) metrics[key] = read(id, field, group);
      const check = [metrics.mrr1, metrics.mrr5, metrics.ndcg1, score];
      if (cells.some((cell, i) => Number(check[i].toFixed(4)) !== numberIn(cell))) {
        throw new Error('NASA evaluation and release table disagree for ' + model);
      }
      if (model === 'INDUS-SDE-ST') metrics.binary = read('indus-sde-st-v0.2-61_30k-ubinary_emb', 'ndcg@5', 'mean', 'hamming');
      if (model === 'INDUS-SDE-ST' || model === 'granite-embedding-small-english-r2') {
        metrics.cap512 = read(id + '-512t', 'ndcg@5');
      }
      if (model === 'granite-embedding-small-english-r2') metrics.cap1024 = read(id + '-1024t', 'ndcg@5');
      return { model, score, metrics, link: results };
    }), 5);
  },
} satisfies Leaderboard;
