import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2609.02059';

// Exact checkpoints from Table F.1 (Appendix F):
// GPT-5.2 -> gpt-5.2-2025-12-11, GPT-5-mini -> gpt-5-mini-2025-08-07,
// Claude-4.5-Haiku -> claude-haiku-4-5-20251001, Claude-4.5-Sonnet -> claude-sonnet-4-5-20250929,
// Qwen3-VL-8B -> Qwen/Qwen3-VL-8B-Instruct, Qwen-2.5-VL-* -> Qwen2.5-VL-*-Instruct,
// Gemini-2.5-Pro / Gemini-2.5-Flash list undated API aliases gemini-2.5-pro / gemini-2.5-flash and stay guarded.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-5.2-Reasoning': { model: 'GPT-5.2', setting: 'Reasoning' },
  'GPT-5.2': { model: 'GPT-5.2', setting: 'Standard' },
  'GPT-5-mini-Reasoning': { model: 'GPT-5-mini', setting: 'Reasoning' },
  'Gemini-2.5-Pro-Reasoning': { model: 'Gemini-2.5-Pro', setting: 'Reasoning' },
  'Gemini-2.5-Flash-Reasoning': { model: 'Gemini-2.5-Flash', setting: 'Reasoning' },
  'Gemini-2.5-Flash': { model: 'Gemini-2.5-Flash', setting: 'Standard' },
  'Claude-4.5-Haiku': { model: 'Claude-4.5-Haiku' },
  'Claude-4.5-Sonnet': { model: 'Claude-4.5-Sonnet' },
  'Qwen-2.5-VL-7B': { model: 'Qwen2.5-VL-7B-Instruct' },
  'Qwen-2.5-VL-32B': { model: 'Qwen2.5-VL-32B-Instruct' },
  'Qwen-2.5-VL-72B': { model: 'Qwen2.5-VL-72B-Instruct' },
  'Qwen3-VL-8B': { model: 'Qwen3-VL-8B-Instruct' },
  'InternVL-3.5-8B': { model: 'InternVL3.5-8B' },
  'InternVL-3.5-30B-A3B': { model: 'InternVL3.5-30B-A3B' },
  'InternVL-3.5-38B': { model: 'InternVL3.5-38B' },
};

export default {
  benchmark: 'dochop',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DocHop (arXiv:${ARXIV}) HTML Table 1 and Table F.1, licensed under CC BY-NC-SA 4.0.`,
  aliases: {
    'LLaVA-Next-LLaMA3-8B': 'llama3-llava-next-8b',
    'IDEFICS3-LLaMA3-8B': 'idefics3-8b-llama3',
  },
  parts: {
    valueRetrieval: { name: 'Value Retrieval', group: 'Task' },
    counting: { name: 'Counting', group: 'Task' },
    numericReasoning: { name: 'Numeric Reasoning', group: 'Task' },
    ranking: { name: 'Ranking', group: 'Task' },
    hypothetical: { name: 'Hypothetical', group: 'Task' },
    factChecking: { name: 'Fact Checking', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /DocHop across task categories/i.test(x.caption),
    );
    if (!t1) throw new Error('dochop: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t1.rows.slice(1)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source Models') { open = true; continue; }
      if (groupLabel === 'Proprietary Models') { open = false; continue; }
      if (groupLabel === 'Proprietary Reasoning Models') { open = false; continue; }
      const raw = (r[0] ?? '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      if (!raw || isRefRow(raw) || /^Random Guessing|^Human Eval/i.test(raw)) continue;
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;

      const mapped = MODEL_MAP[raw] ?? { model: raw };
      const model = guardSnapshot(mapped.model, { postAug2026: true });

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['valueRetrieval', 1],
        ['counting', 2],
        ['numericReasoning', 3],
        ['ranking', 4],
        ['hypothetical', 5],
        ['factChecking', 6],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const row: LeaderboardRow = {
        model,
        score: round(overall, 2),
        ...(open !== undefined ? { open } : {}),
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 20) throw new Error(`dochop: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
