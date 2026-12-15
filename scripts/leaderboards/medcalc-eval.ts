import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.27267';

// Table 5 evaluates DeepSeek-R1-Distill-Qwen-32B ("DeepSeek-R1-32B"), Qwen2.5-7B/32B-Instruct,
// Qwen3-8B, and Qwen3-235B-A22B (Apr-2025 version vs Jul-2025 unspecified -> guarded).
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-R1-32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B (version unspecified)',
};

export default {
  benchmark: 'medcalc-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedCalc-Eval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 5.`,
  headline: 'Clinical quantitative calculation accuracy (%) on MedCalc-Eval from Table 5.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 5\s*:/i.test(x.caption) && /MedCalc-Eval/i.test(x.caption));
    if (!t) throw new Error('medcalc-eval: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(score, 1),
      });
    }
    if (rows.length < 5) throw new Error(`medcalc-eval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
