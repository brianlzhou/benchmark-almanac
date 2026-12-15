import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.00548';

const HARNESS_MAP: Record<string, string> = {
  Antigravity: 'Antigravity CLI',
};

const MODEL_MAP: Record<string, string> = {
  'Qwen3.7 Plus': 'Qwen3.7-Plus',
  'MiMo V2.5 Pro': 'MiMo-V2.5-Pro',
  'MiMo V2.5': 'MiMo-V2.5',
};

function normKey(model: string, harness: string): string {
  return `${model.toLowerCase().replace(/[\s-]+/g, '')}::${harness.toLowerCase().replace(/[\s-]+/g, '')}`;
}

const leaderboard: Leaderboard = {
  benchmark: 'drawai-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  harnesses: 'system',
  headline: 'Overall DrawAI-Flow score (%) combining visual fidelity and graphic editability across model-harness configs (Tables 2, 6, and 11)',
  terms: `Scores parsed from Table 2, Table 6, and Table 11 of the DrawAI-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    fidelity: { name: 'Fidelity', note: 'Asset-level visual fidelity overall score (%)' },
    editability: { name: 'Editability', note: 'Asset-level graphic editability overall score (%)' },
  },
  stats: {
    meanCostUsd: { name: 'Mean Cost', note: 'Mean estimated benchmark cost per operating point (USD)', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && t.rows.some((r) => /Editability/i.test(r.join(' '))));
    const t6 = tables.find((t) => /Table\s+6\b/i.test(t.caption) && t.rows.some((r) => /Simple Baseline/i.test(r.join(' '))));
    const t11 = tables.find((t) => /Table\s+11\b/i.test(t.caption) && t.rows.some((r) => /Mean estimated cost/i.test(r.join(' '))));
    if (!t2 || !t11) throw new Error('drawai-bench: Table 2 or Table 11 not found');

    const partsByKey = new Map<string, { fidelity: number; editability: number }>();
    for (const r of t2.rows) {
      if (r.length < 17) continue;
      const rawM = cleanModel(r[0] ?? '');
      const rawH = cleanModel(r[1] ?? '');
      if (!rawM || /^model$/i.test(rawM)) continue;
      const fid = firstNum(r[9] ?? '');
      const ed = firstNum(r[16] ?? '');
      if (fid === undefined || ed === undefined) continue;
      const m = MODEL_MAP[rawM] ?? rawM;
      const h = HARNESS_MAP[rawH] ?? rawH;
      partsByKey.set(normKey(m, h), { fidelity: round2(fid), editability: round2(ed) });
    }

    const seen = new Set<string>();
    const out: LeaderboardRow[] = [];

    for (const r of t11.rows) {
      if (r.length < 7) continue;
      const rawM = cleanModel(r[0] ?? '');
      const rawH = cleanModel(r[1] ?? '');
      if (!rawM || /^model$/i.test(rawM)) continue;
      const overall = firstNum(r[6] ?? '');
      if (overall === undefined) continue;
      const m = MODEL_MAP[rawM] ?? rawM;
      const h = HARNESS_MAP[rawH] ?? rawH;
      const key = normKey(m, h);
      seen.add(key);

      const metrics: Record<string, number> = {};
      const parts = partsByKey.get(key);
      if (parts) {
        metrics.fidelity = parts.fidelity;
        metrics.editability = parts.editability;
      }
      const cost = firstNum(r[5] ?? '');
      if (cost !== undefined) metrics.meanCostUsd = round2(cost);

      out.push({
        model: m,
        harness: h,
        score: round2(overall),
        metrics,
      });
    }

    // Add any Table 2 strongest-harness model absent from Table 11 (e.g. Gemini 3.5 Flash) using Table 6 Overall
    const t6Overall = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows) {
        if (r.length < 4) continue;
        const rawM = cleanModel(r[0] ?? '');
        const rawH = cleanModel(r[1] ?? '');
        const ov = firstNum(r[3] ?? '');
        if (!rawM || /^model$/i.test(rawM) || ov === undefined) continue;
        const m = MODEL_MAP[rawM] ?? rawM;
        const h = HARNESS_MAP[rawH] ?? rawH;
        t6Overall.set(normKey(m, h), round2(ov));
      }
    }

    for (const r of t2.rows) {
      if (r.length < 17) continue;
      const rawM = cleanModel(r[0] ?? '');
      const rawH = cleanModel(r[1] ?? '');
      if (!rawM || /^model$/i.test(rawM)) continue;
      const fid = firstNum(r[9] ?? '');
      const ed = firstNum(r[16] ?? '');
      if (fid === undefined || ed === undefined) continue;
      const m = MODEL_MAP[rawM] ?? rawM;
      const h = HARNESS_MAP[rawH] ?? rawH;
      const key = normKey(m, h);
      if (seen.has(key)) continue;
      seen.add(key);

      const overall = t6Overall.get(key) ?? round2((fid + ed) / 2);
      out.push({
        model: m,
        harness: h,
        score: overall,
        metrics: {
          fidelity: round2(fid),
          editability: round2(ed),
        },
      });
    }

    return out;
  },
};

export default leaderboard;
