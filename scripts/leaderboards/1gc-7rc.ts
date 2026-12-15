import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  cleanLtxCell,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.17046';

function signedNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/([+-])\s+(\d)/g, '$1$2').trim();
  const m = cleaned.match(/[+-]?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

// Table 3 explicitly lists the exact CLI agent harness and model ID for all seven runs.
const AGENT_META: Record<string, { model: string; harness: string }> = {
  'Sonnet 4.6': { model: 'Claude Sonnet 4.6', harness: 'Claude Code' },
  'Opus 4.6': { model: 'Claude Opus 4.6', harness: 'Claude Code' },
  'Opus 4.7': { model: 'Claude Opus 4.7', harness: 'Claude Code' },
  'GPT 5.5': { model: 'GPT-5.5', harness: 'Codex' },
  'Kimi K2.5': { model: 'Kimi K2.5', harness: 'OpenCode' },
  'Kimi K2.6': { model: 'Kimi K2.6', harness: 'OpenCode' },
  'Qwen 3.6+': { model: 'Qwen3.6-Plus', harness: 'OpenCode' },
};

function cleanAgentKey(raw: string): string {
  return raw.replace(/^[∘○•\s]+/, '').trim();
}

export default {
  benchmark: '1gc-7rc',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from 1GC-7RC (arXiv:${ARXIV}) HTML Tables 4 and 6 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Mean baseline-relative aggregate improvement (Agg, 5 runs per agent) across seven single-GPU ML research challenges from Table 4, with per-task mean metrics in parts and best-of-5 aggregate score (Agg max, Table 6) in stats.',
  aliases: {
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'GPT-5.5': 'gpt-5-5',
    'Kimi K2.5': 'kimi-k2-5',
    'Kimi K2.6': 'kimi-k2-6',
  },
  parts: {
    t1Lm: { name: 'T1: Language Modeling (val bpb)', unit: 'score', better: 'lower' },
    t2Img: { name: 'T2: Image Classification (Top-1 Acc)', unit: 'score', better: 'higher' },
    t3Seg: { name: 'T3: Semantic Segmentation (mIoU)', unit: 'score', better: 'higher' },
    t4Graph: { name: 'T4: Graph Learning (AUROC)', unit: 'score', better: 'higher' },
    t5Tab: { name: 'T5: Tabular Prediction (Acc)', unit: 'score', better: 'higher' },
    t6Ts: { name: 'T6: Time Series Forecasting (MSE)', unit: 'score', better: 'lower' },
    t7Text: { name: 'T7: Text Classification (Acc)', unit: 'score', better: 'higher' },
  },
  stats: {
    aggMax: { name: 'Best-of-5 Aggregate Score (Agg max)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rawHtml = await fetchArxivHtml(ARXIV);
    // Flatten inline <svg><foreignObject><table>...</table></foreignObject></svg> inside
    // Table 4's Qwen 3.6+ cell so outer table parsing does not truncate before the Agg column.
    const html = rawHtml.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, (m) => cleanLtxCell(m));
    const tables = parseLtxTables(html);

    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /Main results: mean/i.test(x.caption),
    );
    if (!t4) throw new Error('1gc-7rc: Table 4 not found');

    const t6 = tables.find(
      (x) => /Table 6\b/i.test(x.caption) && /Best single run per agent/i.test(x.caption),
    );
    const aggMaxByKey = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows.slice(2)) {
        const key = cleanAgentKey(r[0] ?? '');
        if (!key || /^(?:Reference|Baseline|Proprietary)/i.test(key) || isRefRow(key)) continue;
        const v = signedNum(r[r.length - 1]);
        if (v !== undefined) aggMaxByKey.set(key, round(v, 3));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const key = cleanAgentKey(r[0] ?? '');
      if (!key || /^(?:Reference|Baseline|Proprietary)/i.test(key) || isRefRow(key)) continue;
      const agg = signedNum(r[r.length - 1]);
      if (agg === undefined) continue;

      const meta = AGENT_META[key];
      if (!meta) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['t1Lm', 1], ['t2Img', 2], ['t3Seg', 3], ['t4Graph', 4],
        ['t5Tab', 5], ['t6Ts', 6], ['t7Text', 7],
      ];
      for (const [k, idx] of cols) {
        const v = signedNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 4);
      }
      const am = aggMaxByKey.get(key);
      if (am !== undefined) metrics.aggMax = am;

      rows.push({
        model: meta.model,
        harness: meta.harness,
        trials: 5,
        score: round(agg, 3),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`1gc-7rc: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
