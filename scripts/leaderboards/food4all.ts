import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.18289';

// Paper v3 (2026-06-09) predates deepseek-v4-flash-0731; Qwen3-235B variant (original vs 2507) is unspecified.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B': 'Qwen3-235B (variant unspecified)',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
};

export default {
  benchmark: 'food4all',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Food4All (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline:
    'Overall referral hit rate (%) across 300 conversational food referral dialogues on Food4All from Table 3, with single-need and composite-need referral hit rates in parts and retrieval hit rates and average user turns in stats.',
  parts: {
    singleRef: { name: 'Single-Need Cases', group: 'Case Type' },
    compositeRef: { name: 'Composite-Need Cases', group: 'Case Type' },
  },
  stats: {
    retrievalHit: { name: 'Overall Retrieval Hit Rate', unit: '%', better: 'higher' },
    singleRetr: { name: 'Single-Need Retrieval Hit', unit: '%', better: 'higher' },
    compositeRetr: { name: 'Composite-Need Retrieval Hit', unit: '%', better: 'higher' },
    singleTurns: { name: 'Single-Need User Turns', unit: 'count', better: 'lower' },
    compositeTurns: { name: 'Composite-Need User Turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /Referral and retrieval hit rates/i.test(x.caption),
    );
    if (!t) throw new Error('food4all: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const ovRef = firstNum(r[1]);
      if (ovRef === undefined) continue;

      const ovRetr = firstNum(r[2]);
      const sRef = firstNum(r[3]);
      const sRetr = firstNum(r[4]);
      const sTurns = firstNum(r[5]);
      const cRef = firstNum(r[6]);
      const cRetr = firstNum(r[7]);
      const cTurns = firstNum(r[8]);

      const metrics: Record<string, number> = {};
      if (sRef !== undefined) metrics.singleRef = round(sRef, 2);
      if (cRef !== undefined) metrics.compositeRef = round(cRef, 2);
      if (ovRetr !== undefined) metrics.retrievalHit = round(ovRetr, 2);
      if (sRetr !== undefined) metrics.singleRetr = round(sRetr, 2);
      if (cRetr !== undefined) metrics.compositeRetr = round(cRetr, 2);
      if (sTurns !== undefined) metrics.singleTurns = round(sTurns, 2);
      if (cTurns !== undefined) metrics.compositeTurns = round(cTurns, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(ovRef, 2),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`food4all: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
