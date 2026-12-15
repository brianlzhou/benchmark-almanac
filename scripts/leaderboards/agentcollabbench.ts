import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

// Full backbone identifiers verified from Section 5.6 and Table 10 of arXiv:2605.08647.
const COLUMN_MODELS = [
  'GPT-4.1-mini',
  'GPT-5-mini',
  'Gemini 2.5 Flash-Lite',
  'Gemini 3.5 Flash-Lite',
  'Gemini 3.6 Flash',
  'Gemini 3.1 Pro',
  'Qwen3.5-35B-A3B',
  'Qwen3.6-35B-A3B',
  'Llama 3.1 8B Instruct',
  'Llama 3.3 70B Instruct',
];

const board: Leaderboard = {
  benchmark: 'agentcollabbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08647',
  feed: 'https://arxiv.org/html/2605.08647',
  terms: 'Table 3 from the AgentCollabBench paper (arXiv:2605.08647, CC BY 4.0).',
  headline: 'Radioactive Tracer Durability (RTD, higher is better) measuring information preservation across multi-agent handoffs over 10 backbones.',
  stats: {
    idr: { name: 'Instruction Decay Rate', unit: '%', better: 'lower' },
    cpr: { name: 'Consensus Pollution Rate', unit: '%', better: 'lower' },
    clc: { name: 'Cross-Task Leakage Containment', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08647');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Ten backbones/i.test(t.caption));
    if (!tbl) throw new Error('AgentCollabBench Table 3 not found');
    const findRow = (key: string) => tbl.rows.find((r) => new RegExp(`^${key}\\b`, 'i').test((r[0] ?? '').trim()));
    const idrRow = findRow('IDR');
    const rtdRow = findRow('RTD');
    const cprRow = findRow('CPR');
    const clcRow = findRow('CLC');
    if (!rtdRow) throw new Error('AgentCollabBench RTD row not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < COLUMN_MODELS.length; i++) {
      const col = i + 1;
      const rtd = firstNum(rtdRow[col]);
      if (rtd === undefined) continue;
      const idr = firstNum(idrRow?.[col]);
      const cpr = firstNum(cprRow?.[col]);
      const clc = firstNum(clcRow?.[col]);
      rows.push({
        model: guardSnapshot(COLUMN_MODELS[i]),
        score: rtd,
        metrics: {
          ...(idr !== undefined ? { idr } : {}),
          ...(cpr !== undefined ? { cpr } : {}),
          ...(clc !== undefined ? { clc } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
