import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Exact checkpoint identifiers verified from Section 4.1 of arXiv:2609.23925
const MODEL_MAP: Record<string, string> = {
  'Gemini-Flash': 'Gemini 3 Flash',
  'Gemini-Pro': 'Gemini 3 Pro',
  'Claude-Sonnet': 'claude-sonnet-4-5-20250929',
  'Claude-Haiku': 'claude-haiku-4-5-20251001',
  'Qwen3-Coder-30B': 'qwen3-coder-30b-a3b-instruct',
  'Qwen3-Next-80B': 'qwen3-next-80b-a3b-instruct',
  'Minimax-M21': 'minimax-m2.1',
};

const board: Leaderboard = {
  benchmark: 'mcpgen',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.23925',
  feed: 'https://arxiv.org/html/2609.23925',
  terms: 'Table 3 from the MCPGen paper (arXiv:2609.23925, CC BY 4.0).',
  headline: 'Task 1 workflow reconstruction overall accuracy across 100 executable Model Context Protocol projects.',
  stats: {
    task2Indiv: { name: 'Task 2 Tool Individual Pass', unit: '%' },
    task2Collective: { name: 'Task 2 Tool Collective Pass', unit: '%' },
    task3ToolChain: { name: 'Task 3 Extension Tool Chain', unit: '%' },
    task3E2e: { name: 'Task 3 Extension E2E Success', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.23925');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Main results on MCPGen/i.test(t.caption));
    if (!tbl) throw new Error('MCPGen Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const t1Overall = firstNum(r[4]);
      const t2Indiv = firstNum(r[5]);
      const t2Coll = firstNum(r[6]);
      const t3Chain = firstNum(r[7]);
      const t3E2e = firstNum(r[10]);
      if (t1Overall === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: t1Overall,
        metrics: {
          ...(t2Indiv !== undefined ? { task2Indiv: t2Indiv } : {}),
          ...(t2Coll !== undefined ? { task2Collective: t2Coll } : {}),
          ...(t3Chain !== undefined ? { task3ToolChain: t3Chain } : {}),
          ...(t3E2e !== undefined ? { task3E2e: t3E2e } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
