import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.01164';

// Exact release dates from Table 4 (Table 4 & Table 5 disagree on Gemini2.5-Flash 0605 vs 0617,
// and Qwen3-235b-a22b contradicts 20250725 vs original HF repo URL, so both remain guarded).
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Kimi-K2-0711': { model: 'Kimi K2 (Jul 2025)' },
  'Claude-Sonnet-4': { model: 'Claude Sonnet 4' },
  'GPT-4o-Latest': { model: 'GPT-4o (Mar 2025)' },
  'o4-mini-0416': { model: 'o4-mini' },
  'GPT-5-chat': { model: 'GPT-5 Chat' },
  'Claude-Opus-4': { model: 'Claude Opus 4' },
  'Clause-Opus-4.1': { model: 'Claude Opus 4.1' },
  'Qwen3-235b-a22b': { model: 'Qwen3-235B-A22B (variant unspecified)' },
  'Grok-4-0709': { model: 'Grok 4' },
  'Gemini2.5-Flash': { model: 'Gemini 2.5 Flash' },
  'o3-0416': { model: 'o3' },
  'Gemini2.5-Pro': { model: 'Gemini 2.5 Pro (Jun 2025)' },
  'GPT-5-High': { model: 'GPT-5', setting: 'High' },
};

export default {
  benchmark: 'social-welfare-function-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Social Welfare Function Benchmark (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2, 4, and 5.`,
  costPer: 'run',
  headline: 'Social Welfare Function (SWF) composite score balancing collective efficiency (ROI) and distributive fairness (1 - Gini) from Table 2, with Fairness, Efficiency, and input tokens in stats, average output tokens in tokens, and whole-run API cost (USD) from Table 5 in cost.',
  stats: {
    fairness: { name: 'Fairness (1 - Gini)', unit: 'score', better: 'higher' },
    efficiency: { name: 'Efficiency (ROI)', unit: 'score', better: 'higher' },
    inputTokens: { name: 'Average Input Tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Social Welfare Function/i.test(x.caption),
    );
    const t5 = parseLtxSpanTables(html).find(
      (x) => /Table 5\b/i.test(x.caption) && x.rows[0]?.some((c) => /Cost/i.test(c)),
    );
    if (!t2 || !t5) throw new Error('social-welfare-function-benchmark: Tables 2 or 5 not found');

    const usageByModel = new Map<string, { inTok?: number; outTok?: number; cost?: number }>();
    for (const r of t5.rows.slice(1)) {
      const mName = (r[0] ?? '').trim();
      if (!mName) continue;
      usageByModel.set(mName, {
        inTok: firstNum(r[2]),
        outTok: firstNum(r[3]),
        cost: firstNum(r[4]),
      });
    }

    const rows: LeaderboardRow[] = [];
    let inHeuristics = false;
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/Heuristic Strategies/i.test(raw)) {
        inHeuristics = true;
        continue;
      }
      if (inHeuristics || isRefRow(raw) || /^SOTA LLMs$/i.test(raw)) continue;

      const swfScore = firstNum(r[2]);
      if (swfScore === undefined) continue;

      const metrics: Record<string, number> = {};
      const fairness = firstNum(r[3]);
      const efficiency = firstNum(r[4]);
      if (fairness !== undefined) metrics.fairness = round(fairness, 3);
      if (efficiency !== undefined) metrics.efficiency = round(efficiency, 2);

      const u = usageByModel.get(raw);
      if (u?.inTok !== undefined) metrics.inputTokens = round(u.inTok, 0);

      const mapped = MODEL_MAP[raw] ?? { model: raw };
      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score: round(swfScore, 2),
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      if (u?.outTok !== undefined && u.outTok > 0) row.tokens = round(u.outTok, 0);
      if (u?.cost !== undefined && u.cost > 0) row.cost = round(u.cost, 3);
      rows.push(row);
    }

    if (rows.length < 18) throw new Error(`social-welfare-function-benchmark: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
