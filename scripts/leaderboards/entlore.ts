import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.10679';

// Benchmark composition from Appendix G (907 total = 469 L1 + 204 L2 + 234 L3)
const N_L1 = 469;
const N_L2 = 204;
const N_L3 = 234;
const N_TOTAL = N_L1 + N_L2 + N_L3;

const MODEL_MAP: Record<string, string> = {
  'Claude-S 4.6': 'Claude Sonnet 4.6',
  'Qwen3.5-397B': 'Qwen3.5-397B-A17B',
  'DS-V4-Pro': 'DeepSeek-V4-Pro',
  'DS-V4-Flash': 'DeepSeek-V4-Flash',
};

function weightedAcc(r: string[], startCol: number): number | undefined {
  const l1 = firstNum(r[startCol] ?? '');
  const l2 = firstNum(r[startCol + 1] ?? '');
  const l3 = firstNum(r[startCol + 2] ?? '');
  if (l1 === undefined || l2 === undefined || l3 === undefined) return undefined;
  return round2((N_L1 * l1 + N_L2 * l2 + N_L3 * l3) / N_TOTAL);
}

const leaderboard: Leaderboard = {
  benchmark: 'entlore',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Item-weighted overall accuracy (%) under BM25 retrieval across 907 L1/L2/L3 enterprise questions (Table 1)',
  terms: `Scores parsed from Table 1 of the EntLORE paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    l1: { name: 'L1', note: 'Stated lookup accuracy under BM25 (%, 469 items)' },
    l2: { name: 'L2', note: 'Stated composition accuracy under BM25 (%, 204 items)' },
    l3: { name: 'L3', note: 'Latent organizational reasoning accuracy under BM25 (%, 234 items)' },
  },
  stats: {
    graphRagOverall: { name: 'GraphRAG', note: 'Item-weighted overall accuracy under GraphRAG (%)', unit: '%', better: 'higher' },
    graphRagL3: { name: 'GraphRAG L3', note: 'Latent reasoning accuracy under GraphRAG (%)', unit: '%', better: 'higher' },
    llmWikiOverall: { name: 'LLM Wiki', note: 'Item-weighted overall accuracy under LLM Wiki (%)', unit: '%', better: 'higher' },
    ragOverall: { name: 'Flat RAG', note: 'Item-weighted overall accuracy under dense RAG (%)', unit: '%', better: 'higher' },
    agenticOverall: { name: 'Agentic', note: 'Item-weighted overall accuracy under agentic retrieval (%)', unit: '%', better: 'higher' },
    closedBookOverall: { name: 'Closed-Book', note: 'Item-weighted overall accuracy without retrieval (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /GraphRAG/i.test(r.join(' '))));
    if (!t) throw new Error('entlore: Table 1 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 19) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|mean)$/i.test(raw)) continue;
      const bm25 = weightedAcc(r, 4);
      if (bm25 === undefined) continue;

      const l1 = firstNum(r[4] ?? '');
      const l2 = firstNum(r[5] ?? '');
      const l3 = firstNum(r[6] ?? '');
      const closedBook = weightedAcc(r, 1);
      const rag = weightedAcc(r, 7);
      const agentic = weightedAcc(r, 10);
      const llmWiki = weightedAcc(r, 13);
      const graphRag = weightedAcc(r, 16);
      const graphRagL3 = firstNum(r[18] ?? '');

      const metrics: Record<string, number> = {};
      if (l1 !== undefined) metrics.l1 = round2(l1);
      if (l2 !== undefined) metrics.l2 = round2(l2);
      if (l3 !== undefined) metrics.l3 = round2(l3);
      if (graphRag !== undefined) metrics.graphRagOverall = graphRag;
      if (graphRagL3 !== undefined) metrics.graphRagL3 = round2(graphRagL3);
      if (llmWiki !== undefined) metrics.llmWikiOverall = llmWiki;
      if (rag !== undefined) metrics.ragOverall = rag;
      if (agentic !== undefined) metrics.agenticOverall = agentic;
      if (closedBook !== undefined) metrics.closedBookOverall = closedBook;

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: bm25,
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
