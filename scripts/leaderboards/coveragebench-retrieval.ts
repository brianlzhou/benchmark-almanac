import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Tables 2 and 3 list the initial retriever and reranker separately. Section 4.1
// cites Zhang et al. (2025) for the 8B dense encoder and the separate reranker.
// Keep each two-stage system distinct from either model running on its own.
const dense = 'Qwen3-Embedding-8B';
const rank1 = 'Rank1-7B';
const reranker = 'Qwen3-Reranker-8B';
const pairs: Record<number, string[]> = {
  4: ['BM25', rank1],
  5: [dense, rank1],
  6: ['BM25', reranker],
  7: [dense, reranker],
};

const collections = ['NeuCLIR', 'RAG', 'Fair Rank', 'CAsT', 'CRUX-MultiNews', 'CRUX-DUC04', 'RAGTIME'];
const keys = ['Neuclir', 'Rag', 'FairRank', 'Cast', 'CruxMultiNews', 'CruxDuc04', 'Ragtime'];
const measures = [
  ['alpha', 'α-nDCG@20'],
  ['recall', 'StRecall@20'],
  ['ndcg', 'nDCG@20'],
] as const;
const columns = (prefix: string, start: number) =>
  Object.fromEntries(keys.map((key, index) => [prefix + key, start + index]));

export default publishedArxiv({
  benchmark: 'coveragebench-retrieval',
  paper: '2603.20034v1',
  terms: 'Samuel et al. publish Tables 2 and 3 under CC BY 4.0 on arXiv.',
  headline: 'Table 3 reports the average α-nDCG@20 across seven collections. This measure rewards early results that cover new facts.',
  parts: Object.fromEntries(measures.flatMap(([prefix, group]) =>
    collections.map((name, i) => [prefix + keys[i], { name, group, unit: 'score' }]))),
  stats: {
    recall: { name: 'Average StRecall@20', unit: 'score', better: 'higher' },
    ndcg: { name: 'Average nDCG@20', unit: 'score', better: 'higher' },
  },
  blocks: [{
    anchor: 'S3.T3',
    digest: '6ce1a032863a5be12579',
    figureDigest: '1c3e62cfcd296c96b9d4',
    rows: [2, 3, 4, 5, 6, 7],
    model: 0,
    names: { 3: dense, ...Object.fromEntries(Object.entries(pairs).map(([row, pair]) => [row, pair.join(' + ')])) },
    modelPools: pairs,
    score: 9,
    metrics: { ...columns('alpha', 2), ...columns('recall', 10), recall: 17 },
    supplements: [{
      anchor: 'S3.T2',
      digest: 'af5a1c1c081e69fd48c6',
      figureDigest: '605c931f4ed8cdac0030',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      metrics: { ...columns('ndcg', 2), ndcg: 9 },
    }],
  }],
});
