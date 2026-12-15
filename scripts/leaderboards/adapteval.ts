import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.04540';

// Exact dated checkpoints explicitly listed in paper Section IV-C.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'DeepSeek-V3': 'DeepSeek-V3-1226',
  'Gemini-2.0': 'Gemini 2.0 Flash (Feb 2025)',
  'Llama-3.3': 'Llama-3.3-70B-Instruct',
  'Qwen2.5-Coder': 'Qwen2.5-Coder-14B-Instruct',
  'Codestral': 'Codestral-22B-v0.1',
};

export default {
  benchmark: 'adapteval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AdaptEval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table IV.`,
  headline: 'AdaptEval non-oracle (NoCtx) task-level pass@1-t (%) under task-level (TReq) and adaptation-level (AReq) requirements from Table IV, with pass@5-t and oracle-context pass@1-t in stats.',
  stats: {
    passAt5: { name: 'pass@5-t (NoCtx)', unit: '%', better: 'higher' },
    oraclePassAt1: { name: 'Oracle-context pass@1-t', unit: '%', better: 'higher' },
    oraclePassAt5: { name: 'Oracle-context pass@5-t', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE IV\b/i.test(x.caption) && /AdaptEval/i.test(x.caption));
    if (!t) throw new Error('adapteval: Table IV not found');

    type Entry = { treq1?: number; treq5?: number; areq1?: number; areq5?: number };
    const noCtx = new Map<string, Entry>();
    const oracle = new Map<string, Entry>();

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const ctx = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const e: Entry = {
        treq1: firstNum(r[2]),
        treq5: firstNum(r[3]),
        areq1: firstNum(r[4]),
        areq5: firstNum(r[5]),
      };
      if (/^NoCtx$/i.test(ctx)) noCtx.set(raw, e);
      else if (/^Oracle$/i.test(ctx)) oracle.set(raw, e);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, nc] of noCtx) {
      const or = oracle.get(raw);
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (nc.treq1 !== undefined) {
        const metrics: Record<string, number> = {};
        if (nc.treq5 !== undefined) metrics.passAt5 = round(nc.treq5, 2);
        if (or?.treq1 !== undefined) metrics.oraclePassAt1 = round(or.treq1, 2);
        if (or?.treq5 !== undefined) metrics.oraclePassAt5 = round(or.treq5, 2);
        rows.push({ model, setting: 'TReq', score: round(nc.treq1, 2), metrics });
      }
      if (nc.areq1 !== undefined) {
        const metrics: Record<string, number> = {};
        if (nc.areq5 !== undefined) metrics.passAt5 = round(nc.areq5, 2);
        if (or?.areq1 !== undefined) metrics.oraclePassAt1 = round(or.areq1, 2);
        if (or?.areq5 !== undefined) metrics.oraclePassAt5 = round(or.areq5, 2);
        rows.push({ model, setting: 'AReq', score: round(nc.areq1, 2), metrics });
      }
    }
    if (rows.length < 12) throw new Error(`adapteval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
