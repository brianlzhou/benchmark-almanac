import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.02372';

// Exact API identifiers verified in Table 5
const MODEL_MAP: Record<string, string> = {
  'GPT-4o Mini': 'gpt-4o-mini',
  'GPT-5.4 Mini': 'gpt-5.4-mini',
  'GPT-5.5': 'gpt-5.5',
  'Claude Opus 4.7': 'claude-opus-4.7',
  'Claude Haiku 4.5': 'claude-haiku-4.5',
  'Qwen 3.5 9B': 'Qwen3.5-9B',
  'Qwen 3.5 35B': 'Qwen3.5-35B-A3B',
  'Mistral Small 24B': 'mistral-small-3.2-24b-instruct',
  'Ministral 3 14B': 'Ministral 3 14B',
  'DeepSeek V4 Flash': 'DeepSeek-V4-Flash',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'Gemini 3.1 Pro': 'gemini-3.1-pro-preview',
  'Gemini 3 Flash': 'gemini-3-flash-preview',
};

const leaderboard: Leaderboard = {
  benchmark: 'predact-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Final at-risk decision F1 (%) averaged across 10 cells (5 tool accuracies by 2 datasets, 10 runs per cell, Table 16)',
  terms: `Scores parsed from Table 5, Table 12, Table 16, and Table 18 of the PredActBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    predactCs: { name: 'PredAct-CS', note: 'Mean final F1 across five accuracy levels on PredAct-CS (%)' },
    oulad: { name: 'OULAD', note: 'Mean final F1 across five accuracy levels on OULAD (%)' },
  },
  stats: {
    f1Init: { name: 'Initial F1', note: 'Pre-dialogue initial at-risk F1 (%)', unit: '%', better: 'higher' },
    rair: { name: 'RAIR', note: 'Relative AI reliance rate (%)', unit: '%', better: 'higher' },
    rsr: { name: 'RSR', note: 'Relative self-reliance rate (%)', unit: '%', better: 'higher' },
    medianLatencySec: { name: 'Median Latency', note: 'Median episode dialogue latency (seconds)', unit: 'seconds', better: 'lower' },
    costPerEp: { name: 'Total Cost/Ep', note: 'Estimated total episode cost including assistant overhead (USD)', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tMain = tables.find((t) => /Table\s+16\b/i.test(t.caption) && t.rows.some((r) => /\bRAIR\b/.test(r.join(' '))));
    if (!tMain) throw new Error('predact-bench: Table 16 not found');

    const tCost = tables.find((t) => /Table\s+12\b/i.test(t.caption) && t.rows.some((r) => /Median lat/i.test(r.join(' '))));
    const costMap = new Map<string, { lat?: number; cost?: number }>();
    if (tCost) {
      for (const r of tCost.rows) {
        if (r.length < 6) continue;
        const m = cleanModel(r[0] ?? '');
        if (!m || /^(model|assistant|\()/i.test(m)) continue;
        costMap.set(m.toLowerCase(), {
          lat: firstNum(r[2] ?? ''),
          cost: firstNum(r[5] ?? ''),
        });
      }
    }

    const tSplit = tables.find((t) => /Table\s+18\b/i.test(t.caption) && t.rows.some((r) => /PredAct-CS/i.test(r.join(' '))));
    const splitMap = new Map<string, { cs?: number; oulad?: number }>();
    if (tSplit) {
      for (const r of tSplit.rows) {
        if (r.length < 3) continue;
        const m = cleanModel(r[0] ?? '');
        const ds = (r[1] ?? '').trim();
        const ov = firstNum(r[2] ?? '');
        if (!m || ov === undefined) continue;
        const cur = splitMap.get(m.toLowerCase()) ?? {};
        if (/PredAct-CS/i.test(ds)) cur.cs = round2(ov);
        else if (/OULAD/i.test(ds)) cur.oulad = round2(ov);
        splitMap.set(m.toLowerCase(), cur);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of tMain.rows) {
      if (r.length < 6) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|mean)$/i.test(raw)) continue;
      const f1Final = firstNum(r[2] ?? '');
      if (f1Final === undefined) continue;

      const metrics: Record<string, number> = {};
      const f1Init = firstNum(r[1] ?? '');
      const rair = firstNum(r[4] ?? '');
      const rsr = firstNum(r[5] ?? '');
      if (f1Init !== undefined) metrics.f1Init = round2(f1Init);
      if (rair !== undefined) metrics.rair = round2(rair);
      if (rsr !== undefined) metrics.rsr = round2(rsr);

      const sp = splitMap.get(raw.toLowerCase());
      if (sp?.cs !== undefined) metrics.predactCs = sp.cs;
      if (sp?.oulad !== undefined) metrics.oulad = sp.oulad;

      const cm = costMap.get(raw.toLowerCase());
      if (cm?.lat !== undefined) metrics.medianLatencySec = round2(cm.lat);
      if (cm?.cost !== undefined) metrics.costPerEp = Number(cm.cost.toFixed(4));

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(f1Final),
        trials: 10,
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
