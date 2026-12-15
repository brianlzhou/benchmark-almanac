import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  Qwen3: 'Qwen3-14B',
  'Llama3.2': 'Llama-3.2-3B-Instruct',
  'Mistral-Nemo': 'Mistral-Nemo-12B',
  'Ministral-3': 'Ministral-3-14B',
  Granite4: 'Granite-4.0-Micro',
  Hermes3: 'Hermes-3-Llama-3.1-8B',
  'GPT-OSS': 'gpt-oss-20b',
  'xLAM-2': 'xLAM-2-8B-fc-r',
  FuncGemma: 'FunctionGemma-270M',
};

const board: Leaderboard = {
  benchmark: 'mcp-granite-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.24161',
  feed: 'https://arxiv.org/html/2609.24161',
  terms: 'Table I from the MCP-Granite paper (arXiv:2609.24161, CC BY 4.0).',
  headline: 'Overall multi-step task completion rate (scaled to percentage) across 81 edge and IoT MCP scenarios.',
  stats: {
    f1: { name: 'Tool Selection F1', unit: '%' },
    argAcc: { name: 'Argument Accuracy', unit: '%' },
    errRate: { name: 'Execution Error Rate', unit: '%', better: 'lower' },
    timeSec: { name: 'Mean Execution Time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.24161');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+I\b/i.test(t.caption) && /overall performance/i.test(t.caption));
    if (!tbl) throw new Error('MCP-Granite Table I not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const tc = firstNum(r[2]);
      const f1 = firstNum(r[3]);
      const argAcc = firstNum(r[4]);
      const timeSec = firstNum(r[5]);
      const errRate = firstNum(r[6]);
      if (tc === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round(tc * 100, 1),
        metrics: {
          ...(f1 !== undefined ? { f1: round(f1 * 100, 1) } : {}),
          ...(argAcc !== undefined ? { argAcc: round(argAcc * 100, 1) } : {}),
          ...(errRate !== undefined ? { errRate } : {}),
          ...(timeSec !== undefined ? { timeSec } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
