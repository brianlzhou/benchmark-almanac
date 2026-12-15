// TREC 2023 Product Search track overview. The run ID is the evaluated system.
// The group column and the two query-length splits are keyed by exact run name.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://trec.nist.gov/pubs/trec32/papers/trackorg.P.pdf';
const board: Leaderboard = {
  benchmark: 'trec-product-search-2023', feed, url: feed, static: 'paper',
  terms: 'NIST publishes submission statistics, run scores and short and long query results in its public track overview.',
  headline: 'Mean NDCG@10 for each submitted retrieval run on the full 182-query evaluation, on a 0–1 scale.',
  parts: { short: 'Short queries (81)', long: 'Long queries (101)' },
  stats: {
    infap: { name: 'Inferred average precision', unit: 'score', better: 'higher' },
    ndcg100: { name: 'NDCG@100', unit: 'score', better: 'higher' },
    recall10: { name: 'Recall@10', unit: 'score', better: 'higher' },
    recall100: { name: 'Recall@100', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f');
    const runs = pages.find(p => p.includes('Table 3: Summary of results for all runs.'));
    const splits = pages.find(p => p.includes('Table 11: Mean NDCG@10 performance'));
    if (!runs || !splits || !/Run Group InfAP NDCG @10 NDCG @100 R@10 R@100/.test(runs.replace(/\s+/g, ' ')) ||
        !splits.replace(/\s+/g, ' ').includes('NDCG @10 (All) NDCG@10 (Short) NDCG@10 (Long)')) {
      throw new Error('TREC product search result columns changed');
    }
    const split = new Map<string, number[]>();
    for (const line of splits.split('\n')) {
      const [name, ...values] = line.trim().split(/\s+/);
      if (values.length !== 3 || !values.every(s => /^0\.\d{4}$/.test(s))) continue;
      if (split.has(name)) throw new Error('Repeated run ' + name);
      split.set(name, values.map(Number));
    }
    const rows: LeaderboardRow[] = [];
    for (const line of runs.split('\n')) {
      const [model, submitter, ...values] = line.trim().split(/\s+/);
      if (values.length !== 5 || !values.every(s => /^0\.\d{4}$/.test(s))) continue;
      const [infap, score, ndcg100, recall10, recall100] = values.map(Number);
      const valuesByLength = split.get(model);
      if (!valuesByLength || valuesByLength[0] !== score) throw new Error('Inconsistent TREC run ' + model);
      split.delete(model);
      const [, short, long] = valuesByLength;
      rows.push({ model, score, submitter, metrics: {infap, ndcg100, recall10, recall100, short, long} });
    }
    if (rows.length !== 62 || split.size) throw new Error('Incomplete TREC product search results');
    return rows;
  },
};
export default board;
