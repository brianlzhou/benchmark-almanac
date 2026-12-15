import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.07447';

const STRATEGY_MAP: Record<string, string> = {
  'w/o': 'No gaze',
  T: 'Textual gaze',
  V: 'Visual gaze',
  S: 'Sequential gaze map',
};

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4o mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^LLaVA-NeXT-Video-7B$/i.test(s)) return 'LLaVA-NeXT-Video-7B-Qwen2';
  if (/^MiniCPM-o 2\.6-8B$/i.test(s)) return 'MiniCPM-o-2_6';
  return s;
}

export default {
  benchmark: 'egogazevqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EgoGazeVQA (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    spatial: { name: 'Spatial', group: 'Reasoning Categories', unit: '%', better: 'higher' },
    temporal: { name: 'Temporal', group: 'Reasoning Categories', unit: '%', better: 'higher' },
    causal: { name: 'Causal', group: 'Reasoning Categories', unit: '%', better: 'higher' },
  },
  headline:
    'Average multiple-choice accuracy (Avg., %) across Spatial, Temporal, and Causal egocentric video QA under four gaze-prompting strategies (No gaze, Textual gaze, Visual gaze, Sequential gaze map) from Table 3 of EgoGazeVQA (arXiv:2509.07447), excluding the Human baseline. Undated GPT-4o mini is guarded, and LLaVA-NeXT-Video-7B (Qwen2-7B backbone per Table 5) is kept uncataloged.',
  aliases: {
    'Gemini 2.0 Flash-Lite': 'gemini-2-0-flash-lite',
    'MiniCPM-o-2_6': 'minicpm-o-2-6',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /EgoGazeVQA/i.test(tbl.caption),
    );
    if (!t) throw new Error('egogazevqa: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 6) continue;
      const raw = cleanLtxCell(r[0]);
      const strat = cleanLtxCell(r[1]);
      if (!raw || /^Human$/i.test(raw)) continue;
      const setting = STRATEGY_MAP[strat];
      const nums = r.slice(2, 6).map(firstNum);
      if (!setting || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        setting,
        score: v[3],
        metrics: {
          spatial: v[0],
          temporal: v[1],
          causal: v[2],
        },
      });
    }
    if (rows.length !== 28) throw new Error(`egogazevqa: expected 28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
