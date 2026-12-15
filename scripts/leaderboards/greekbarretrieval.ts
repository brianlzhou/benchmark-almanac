// GreekBarRetrieval measures how well systems rank applicable statutory articles for Greek bar exam questions.
// Table 3 lists nDCG@10 first. Table 17 supplies per-query costs and token usage for selected systems.
import type { Leaderboard } from './types.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2608.18752';
const board: Leaderboard = {
  benchmark: 'greekbarretrieval', static: 'paper', url: feed, feed,
  terms: 'The authors publish the paper under the terms at https://arxiv.org/abs/2608.18752.',
  stats:{
    bm25K1: { name: 'BM25 k1', unit: 'score', note: 'Default term saturation parameter for the main experiments, from Table 15 and Appendix D.' },
    bm25B: { name: 'BM25 b', unit: 'score', note: 'Default document length normalization parameter for the main experiments.' },
    embeddingDimensions: { name: 'Embedding dimensions', unit: 'count', note: 'Table 16 specifies the output dimensionality for Gemini-001.' },
    ndcg100:{name:'nDCG@100',unit:'score',better:'higher'}, recall10:{name:'Recall@10',unit:'score',better:'higher'}, recall100:{name:'Recall@100',unit:'score',better:'higher'}, map100:{name:'MAP@100',unit:'score',better:'higher'},
    callsPerQuery:{name:'Calls per query',unit:'count'}, secondsPerQuery:{name:'Time per query',unit:'seconds',better:'lower'}, totalTokens:{name:'Total tokens',unit:'tokens'}, retrievalPoolCost:{name:'Retrieval pool cost',unit:'usd',better:'lower'},
  },
  aliases: { 'Qwen3-8B': 'qwen3-embedding-8b', 'Qwen3-4B': 'qwen3-embedding-4b', 'Qwen3-0.6B': 'qwen3-embedding-0-6b' },
  async fetch() {
    const tables = flatPaperTables(await paperHtml(feed)).map(grid);
    const t = tables.find(t => t[0].join('|') === 'Model|N@10|N@100|R@10|R@100|MAP');
    const costs = tables.find(t => t[0].join('|') === 'System|Calls/q|Time/q|Embed tok/q|LLM tok/q|USD/q|retrieval pool cost');
    if (!t || !costs) throw new Error('Missing main results or cost table');
    const sparse = tables.find(t => t[0].join('|') === 'BM25 variant|Resource ID|Implementation details|Resource');
    const dense = tables.find(t => t[0].join('|') === 'Retriever|Interface|Implementation details|Resource');
    const bm25 = sparse?.find(r => r[0] === 'BM25 base' && r[1] === 'rank_bm25')?.[2]
      .match(/BM25Okapi with k_\{1\}=(\d+\.\d+) and b=(\d+\.\d+)\./);
    const dims = dense?.find(r => r[0] === 'Gemini-001')?.[2].match(/output dimensionality is set to (\d+)\./);
    if (!bm25 || !dims) throw new Error('GreekBarRetrieval implementation details changed');
    return checked(t.slice(1).filter(r => r[0] !== r[1]).map(([name, ndcg, ndcg100, recall10, recall100, map100]) => {
      const metrics: Record<string, number> = { ndcg100: numberCell(ndcg100), recall10: numberCell(recall10),
        recall100: numberCell(recall100), map100: numberCell(map100) };
      // Appendix D explicitly applies the defaults to every main BM25 system.
      if (['BM25', 'Reform- BM25', 'ReAct-BM25'].includes(name)) {
        metrics.bm25K1 = Number(bm25[1]);
        metrics.bm25B = Number(bm25[2]);
      }
      if (name === 'Gemini-001') metrics.embeddingDimensions = Number(dims[1]);
      const costName = name.replace(/\bBM25$/, 'BM25-GreekStemmer');
      const c = costs.find(r => r[0] === (name === 'ReAct-BM25' ? 'ReAct-BM25 (10 rounds)' : costName));
      let cost: number | undefined;
      if (c) {
        cost = numberCell(c[5]);
        metrics.callsPerQuery = numberCell(c[1]);
        metrics.secondsPerQuery = numberCell(c[2].slice(0,-1)) * (c[2].endsWith('m') ? 60 : 1);
        const tokenCounts = c.slice(3,5).filter(s => s !== '–').map(s => numberCell(s.replace(/k$/, '')) * (s.endsWith('k') ? 1000 : 1));
        if (tokenCounts.length) metrics.totalTokens = tokenCounts.reduce((sum, n) => sum + n, 0);
        if (c[6] !== '–') metrics.retrievalPoolCost = numberCell(c[6]);
      }
      const denseRewrite = name === 'Reform- Qwen3-8B';
      const sparseRewrite = name === 'Reform- BM25' || name === 'ReAct-BM25';
      const model = denseRewrite ? 'Qwen3-8B' : sparseRewrite ? 'gpt-oss-120b' : name;
      return { model, score: numberCell(ndcg), metrics, cost, harness: denseRewrite || sparseRewrite ? name : undefined,
        models: denseRewrite ? [model, 'gpt-oss-120b'] : undefined };
    }), 13);
  },
};
export default board;
