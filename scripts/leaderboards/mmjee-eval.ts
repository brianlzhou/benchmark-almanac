import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.09339';

// Exact names confirmed in Table 7 / Section 4 of the paper.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Kimi VL Thinking 2506 16B': { model: 'Kimi-VL-A3B-Thinking-2506' },
  'Qwen 2.5 VL 7B': { model: 'Qwen2.5-VL-7B-Instruct' },
  'InternVL3 8B': { model: 'InternVL3-8B' },
  'InternVL 3.5 14B': { model: 'InternVL3.5-14B' },
  'InternVL 3.5 30B': { model: 'InternVL3.5-30B-A3B' },
  'InternVL3 78B': { model: 'InternVL3-78B' },
  'Gemma 3 27B': { model: 'Gemma-3-27B-IT' },
  'Llama4 Scout 109B': { model: 'Llama 4 Scout' },
  'Qwen3 VL 235B Instruct': { model: 'Qwen3-VL-235B-A22B-Instruct' },
  'Llama4 Maverick 400B': { model: 'Llama 4 Maverick' },
  'GPT-5-mini ‘Medium’': { model: 'GPT-5-mini', setting: 'Medium' },
  "GPT-5-mini 'Medium'": { model: 'GPT-5-mini', setting: 'Medium' },
  'Gemini 2.5 Flash 09-2025': { model: 'Gemini 2.5 Flash (Sep 2025)' },
};

function parenPct(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\((-?\d+(?:\.\d+)?)%\)/);
  return m ? Number(m[1]) : undefined;
}

export default {
  benchmark: 'mmjee-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from mmJEE-Eval (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline:
    'Pass@1 accuracy (%) across all 1,460 questions in mmJEE-Eval (2019 to 2025 JEE Advanced) from Table 3, with held-out 2025 accuracy in parts and official JEE marking percentages (raw and confidence-thresholded) in stats.',
  parts: {
    set2025: { name: '2025 Held-Out Set', group: 'Split' },
  },
  stats: {
    marksPct: { name: 'JEE Marking Score', unit: '%', better: 'higher' },
    marksCtPct: { name: 'Confidence-Thresholded Marks', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /mmJEE-Eval/i.test(x.caption),
    );
    if (!t) throw new Error('mmjee-eval: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:random|human|Δ|delta)/i.test(raw)) continue;

      const fullAcc = firstNum(r[1]);
      if (fullAcc === undefined) continue;

      const acc2025 = firstNum(r[2]);
      const marks = parenPct(r[3]);
      const marksCt = parenPct(r[4]);

      const mapped = MODEL_MAP[raw];
      const model = guardSnapshot(mapped ? mapped.model : raw);
      const metrics: Record<string, number> = {};
      if (acc2025 !== undefined) metrics.set2025 = round(acc2025, 2);
      if (marks !== undefined) metrics.marksPct = round(marks, 2);
      if (marksCt !== undefined) metrics.marksCtPct = round(marksCt, 2);

      const row: LeaderboardRow = {
        model,
        score: round(fullAcc, 2),
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 15) throw new Error(`mmjee-eval: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
