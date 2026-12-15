import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.24943';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1 (snapshot unspecified)';
  if (s === 'Qwen3-4B-Thinking') return 'Qwen3-4B-Thinking-2507';
  if (s === 'Qwen3-30B-A3B-Thinking') return 'Qwen3-30B-A3B-Thinking-2507';
  if (s === 'Qwen3-235B-A22B-Thinking') return 'Qwen3-235B-A22B-Thinking-2507';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'finmcp-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main tool-invocation evaluation across Single-Tool, Multi-Tool, and Multi-Turn financial MCP workflows (Table 2) in FinMCP-Bench (arXiv:2603.24943, CC BY 4.0).',
  headline: 'Overall Tool F1 (%) across all 613 financial MCP queries (145 Single-Tool, 249 Multi-Tool, and 219 Multi-Turn workflows), paired with Exact Match Rate (EMR).',
  parts: {
    emr: { name: 'All EMR', unit: '%', better: 'higher', note: 'Exact Match Rate (%) across all 613 queries (Table 2).' },
    toolPrecision: { name: 'All Tool Precision', unit: '%', better: 'higher', note: 'Overall Tool Precision (%) across all queries (Table 2).' },
    toolRecall: { name: 'All Tool Recall', unit: '%', better: 'higher', note: 'Overall Tool Recall (%) across all queries (Table 2).' },
    singleToolTf1: { name: 'Single-Tool TF1', unit: '%', better: 'higher', note: 'Tool F1 (%) on 145 Single-Tool queries (Table 2).' },
    multiToolTf1: { name: 'Multi-Tool TF1', unit: '%', better: 'higher', note: 'Tool F1 (%) on 249 Multi-Tool queries (Table 2).' },
    multiTurnTf1: { name: 'Multi-Turn TF1', unit: '%', better: 'higher', note: 'Tool F1 (%) on 219 Multi-Turn queries (Table 2).' },
    singleToolEmr: { name: 'Single-Tool EMR', unit: '%', better: 'higher', note: 'Exact Match Rate (%) on Single-Tool queries (Table 2).' },
    multiToolEmr: { name: 'Multi-Tool EMR', unit: '%', better: 'higher', note: 'Exact Match Rate (%) on Multi-Tool queries (Table 2).' },
    multiTurnEmr: { name: 'Multi-Turn EMR', unit: '%', better: 'higher', note: 'Exact Match Rate (%) on Multi-Turn queries (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Results.*on FinMCP-Bench/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 17) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const allTf1 = num(r[15]);
      if (allTf1 == null) continue;
      const metrics: Record<string, number> = {};
      const sTf1 = num(r[3]); if (sTf1 != null) metrics.singleToolTf1 = sTf1;
      const sEmr = num(r[4]); if (sEmr != null) metrics.singleToolEmr = sEmr;
      const mTf1 = num(r[7]); if (mTf1 != null) metrics.multiToolTf1 = mTf1;
      const mEmr = num(r[8]); if (mEmr != null) metrics.multiToolEmr = mEmr;
      const tTf1 = num(r[11]); if (tTf1 != null) metrics.multiTurnTf1 = tTf1;
      const tEmr = num(r[12]); if (tEmr != null) metrics.multiTurnEmr = tEmr;
      const allTp = num(r[13]); if (allTp != null) metrics.toolPrecision = allTp;
      const allTr = num(r[14]); if (allTr != null) metrics.toolRecall = allTr;
      const allEmr = num(r[16]); if (allEmr != null) metrics.emr = allEmr;
      entries.push({ model: normModel(raw), score: allTf1, metrics });
    }
    return entries;
  },
};

export default board;
