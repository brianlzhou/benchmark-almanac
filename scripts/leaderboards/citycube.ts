import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.14339';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.1-251113': 'GPT-5.1',
  'Qwen-3-VL-Plus': 'Qwen3-VL-Plus',
  'Doubao-seed1.6-251015': 'Doubao-Seed-1.6 (Oct 2025 snapshot)',
  'LLaVA-Onevision-7B': 'LLaVA-OneVision 7B',
};

export default {
  benchmark: 'citycube',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CityCube (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'CityCube overall multi-view urban spatial reasoning accuracy (%) across 5,022 QA pairs and five cognitive dimensions from Table 2, excluding the test-set fine-tuning split.',
  parts: {
    worldKnowledge: 'World Knowledge',
    perspectiveTaking: 'Perspective Taking',
    spatialRelation: 'Spatial Relation',
    mentalRecon: 'Mental Reconstruction',
    compReasoning: 'Comprehensive Reasoning',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /overall QA pairs/i.test(x.caption));
    if (!t) throw new Error('citycube: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      // Stop before the held-out fine-tuning test-set split.
      if (/^Fine-Tuning/i.test(raw)) break;
      if (isRefRow(raw) || /Human Level|Models$/i.test(raw)) continue;
      const avg = firstNum(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const wk = firstNum(r[3]); if (wk !== undefined) metrics.worldKnowledge = round(wk, 1);
      const pt = firstNum(r[7]); if (pt !== undefined) metrics.perspectiveTaking = round(pt, 1);
      const sr = firstNum(r[11]); if (sr !== undefined) metrics.spatialRelation = round(sr, 1);
      const mr = firstNum(r[15]); if (mr !== undefined) metrics.mentalRecon = round(mr, 1);
      const cr = firstNum(r[19]); if (cr !== undefined) metrics.compReasoning = round(cr, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 1),
        metrics,
      });
    }
    if (rows.length < 24) throw new Error(`citycube: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
