import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.23477';

// Section 4.1 explicitly specifies GPT-o3-2025-04-16; Gemini-2.5-Pro, Gemini-2.0-Flash,
// and GPT-4o are undated and left guarded.
const MODEL_MAP: Record<string, string> = {
  'GPT-o3': 'o3-2025-04-16',
  'Gemma-3-27B': 'Gemma-3-27B-IT',
  'GLM-4.1V-9B': 'GLM-4.1V-9B-Thinking',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
};

export default {
  benchmark: 'mmtutorbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMTutorBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'Total pedagogical tutoring score (0 to 6 rubric sum) on MMTutorBench from Table 3, with the six individual rubric dimension scores in parts.',
  parts: {
    insight: { name: 'Insight Discovery', group: 'Pedagogical Rubric' },
    opForm: { name: 'Operation Formulation', group: 'Pedagogical Rubric' },
    opExec: { name: 'Operation Execution', group: 'Pedagogical Rubric' },
    scope: { name: 'Solution Scope Control', group: 'Pedagogical Rubric' },
    brevity: { name: 'Brevity', group: 'Pedagogical Rubric' },
    coherence: { name: 'Coherence', group: 'Pedagogical Rubric' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3:/i.test(x.caption) && /MMTutorBench/i.test(x.caption));
    if (!t) throw new Error('mmtutorbench: Table 3 not found');

    const keys = ['insight', 'opForm', 'opExec', 'scope', 'brevity', 'coherence'];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary|Open-Source)/i.test(raw)) continue;
      const tot = firstNum(r[1]);
      if (tot === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(tot, 2),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`mmtutorbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
