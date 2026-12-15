import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.15649';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
  'Qwen3-VL-235B-A22B': 'Qwen3-VL-235B-A22B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Gemma3-27B': 'Gemma 3 27B',
};

export default {
  benchmark: 'vtcbench-compression',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VTCBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 7.`,
  headline: 'VTCBench-Wild overall accuracy (%) across Retrieval, Reasoning, and Memory tasks under vision-text compression from Table 7 (excluding text-only uncompressed reference baselines).',
  parts: {
    retrieval: 'Retrieval',
    reasoning: 'Reasoning',
    memory: 'Memory',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 7\b/i.test(x.caption) && /VTCBench-Wild/i.test(x.caption));
    if (!t) throw new Error('vtcbench-compression: Table 7 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /\(Text Only\)/i.test(raw)) continue;
      const ov = firstNum(r[4]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const ret = firstNum(r[1]); if (ret !== undefined) metrics.retrieval = round(ret, 2);
      const rea = firstNum(r[2]); if (rea !== undefined) metrics.reasoning = round(rea, 2);
      const mem = firstNum(r[3]); if (mem !== undefined) metrics.memory = round(mem, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(ov, 2),
        metrics,
      });
    }
    if (rows.length !== 17) throw new Error(`vtcbench-compression: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
