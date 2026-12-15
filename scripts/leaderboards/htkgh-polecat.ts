import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.00430';

// Table 1 caption explicitly maps column abbreviations to exact checkpoints:
// L = Llama-3.1-8B-Instruct, Q4N = Qwen3-4B-Instruct-2507, Q8N = Qwen3-8B (non-thinking),
// G4 = gemma-3-4b-it, G12 = gemma-3-12b-it, D = DeepSeek-R1-Distill-Qwen-7B,
// Q4T = Qwen3-4B-Thinking-2507, Q8T = Qwen3-8B (thinking), O = openai/gpt-oss-20b.
const COL_SPECS: { col: number; model: string; setting?: string }[] = [
  { col: 7, model: 'Llama-3.1-8B-Instruct' },
  { col: 8, model: 'Qwen3-4B-Instruct-2507' },
  { col: 9, model: 'Qwen3-8B', setting: 'non-thinking' },
  { col: 10, model: 'Gemma-3-4B-IT' },
  { col: 11, model: 'Gemma-3-12B-IT' },
  { col: 12, model: 'DeepSeek-R1-Distill-Qwen-7B' },
  { col: 13, model: 'Qwen3-4B-Thinking-2507' },
  { col: 14, model: 'Qwen3-8B', setting: 'thinking' },
  { col: 15, model: 'gpt-oss-20b' },
];

export default {
  benchmark: 'htkgh-polecat',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HTKGH / POLECAT (arXiv:${ARXIV}, Table 1), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    allFilters: { name: 'All Filters (Entity+Loc+Ctx)', group: 'Filter Regimes', unit: '%', better: 'higher' },
    noFilters: { name: 'No Filters (Unfiltered)', group: 'Filter Regimes', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Hits@1 / top-1 forecasting accuracy (%) averaged across all eight Regular filter configurations on POLECAT hyper-relational temporal knowledge graphs in Table 1 of arXiv:2601.00430, with All-Filters (True/True/True) and No-Filters (False/False/False) configurations in parts. Higher is better. Non-LLM heuristic baselines and Shuffled delta rows are excluded, and exact checkpoints follow the Table 1 legend.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen3-4B-Instruct-2507': 'qwen3-4b-instruct-2507',
    'Qwen3-8B': 'qwen3-8b',
    'Gemma-3-4B-IT': 'gemma-3-4b',
    'Gemma-3-12B-IT': 'gemma-3-12b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'Qwen3-4B-Thinking-2507': 'qwen3-4b-thinking-2507',
    'gpt-oss-20b': 'gpt-oss-20b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Regular/i.test(r[0] ?? '') && r.length >= 16) && tbl.rows.some((r) => /Q4N/i.test(r.join(' '))),
    );
    if (!t) throw new Error('htkgh-polecat: Table 1 not found');

    const regRows = t.rows.filter((r) => /^Regular$/i.test(cleanLtxCell(r[0] ?? '')) && r.length >= 16);
    if (regRows.length !== 8) throw new Error(`htkgh-polecat: expected 8 Regular rows, got ${regRows.length}`);

    const rows: LeaderboardRow[] = [];
    for (const spec of COL_SPECS) {
      const vals: number[] = [];
      let allFilters: number | undefined;
      let noFilters: number | undefined;
      for (const r of regRows) {
        const v = firstNum(r[spec.col]);
        if (v === undefined) continue;
        vals.push(v);
        const f1 = cleanLtxCell(r[1]);
        const f2 = cleanLtxCell(r[2]);
        const f3 = cleanLtxCell(r[3]);
        if (f1 === 'True' && f2 === 'True' && f3 === 'True') allFilters = v;
        if (f1 === 'False' && f2 === 'False' && f3 === 'False') noFilters = v;
      }
      if (vals.length !== 8 || allFilters === undefined || noFilters === undefined) {
        throw new Error(`htkgh-polecat: incomplete Regular values for ${spec.model}`);
      }
      const mean = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      rows.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: mean,
        metrics: { allFilters, noFilters },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
